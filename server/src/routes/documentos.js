import { Router } from 'express';
import { existsSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { db, transacao } from '../db/index.js';
import { ErroApi } from '../erros.js';
import { autenticar, exigirPapel } from '../middlewares/autenticacao.js';
import { receberArquivo, pastaUploads } from '../middlewares/upload.js';
import { notificar, linkAluno, linkProfessor } from '../services/notificacoes.js';
import { buscarEstagio, estagioDoUsuario, documentoDoEstagio } from '../services/estagios.js';

const router = Router();
const aluno = [autenticar, exigirPapel('aluno')];
const professor = [autenticar, exigirPapel('professor')];

const AGORA = "strftime('%Y-%m-%dT%H:%M:%fZ', 'now')";

function mesmoConteudo(a, b) {
  const [caminhoA, caminhoB] = [join(pastaUploads, a), join(pastaUploads, b)];
  return existsSync(caminhoB) && readFileSync(caminhoA).equals(readFileSync(caminhoB));
}

// Etapas 1 e 2: aluno envia o documento e informa se a empresa já assinou.
// A autenticação vem antes do upload, para não gravar arquivo de quem não está logado.
router.post('/:id/documentos/:tipo/enviar', aluno, receberArquivo, (req, res) => {
  const empresaAssinou = req.body?.empresaAssinou === 'true';

  const id = transacao(() => {
    const e = estagioDoUsuario(req.params.id, req.usuario);
    if (e.status !== 'ativo') throw new ErroApi(409, 'Aceite o vínculo antes de enviar documentos.');

    const d = documentoDoEstagio(e.id, req.params.tipo);
    if (d.status === 'aprovado') throw new ErroApi(409, 'Este documento já foi aprovado pelo professor.');
    if (!req.file && d.status === 'devolvido') throw new ErroApi(400, 'Documento devolvido: envie um novo arquivo corrigido.', 'arquivo');
    if (!req.file && !d.arquivo_aluno) throw new ErroApi(400, 'Selecione um arquivo antes de enviar.', 'arquivo');

    db.prepare(`
      UPDATE documentos
         SET status = ?, arquivo_aluno = ?, observacao = NULL, atualizado_em = ${AGORA}
       WHERE id = ?`
    ).run(empresaAssinou ? 'aguardando_professor' : 'aguardando_empresa', req.file?.filename ?? d.arquivo_aluno, d.id);

    notificar(e.professor_id, 'envio', empresaAssinou
      ? `${req.usuario.nome} enviou o ${d.codigo} assinado por ele e pela empresa. Liberado para sua assinatura.`
      : `${req.usuario.nome} enviou o ${d.codigo} (aguardando assinatura da empresa).`,
      linkProfessor(e.id, d.tipo_id));
    return e.id;
  });

  res.json(buscarEstagio(id));
});

// Etapa 3: professor aprova, e para isso precisa anexar o documento com a assinatura dele.
router.post('/:id/documentos/:tipo/aprovar', professor, receberArquivo, (req, res) => {
  const id = transacao(() => {
    const e = estagioDoUsuario(req.params.id, req.usuario);
    const d = documentoDoEstagio(e.id, req.params.tipo);
    if (d.status === 'aprovado') throw new ErroApi(409, 'Este documento já foi aprovado.');
    if (d.status !== 'aguardando_professor') throw new ErroApi(409, 'O professor só pode assinar depois do aluno e da empresa concedente.');
    if (!req.file) throw new ErroApi(400, 'Anexe o documento com a sua assinatura para aprovar.', 'arquivo');
    if (d.arquivo_aluno && mesmoConteudo(req.file.filename, d.arquivo_aluno)) {
      throw new ErroApi(400, 'Este é o mesmo arquivo que o aluno enviou, sem a sua assinatura. Assine o documento e anexe a versão assinada.', 'arquivo');
    }

    db.prepare(`
      UPDATE documentos
         SET status = 'aprovado', arquivo_professor = ?, atualizado_em = ${AGORA}
       WHERE id = ?`
    ).run(req.file.filename, d.id);

    notificar(e.aluno_id, 'aprovacao', `${req.usuario.nome} assinou e aprovou o ${d.codigo} (${d.titulo}).`, linkAluno(d.tipo_id));

    const { faltam } = db.prepare("SELECT count(*) AS faltam FROM documentos WHERE estagio_id = ? AND status <> 'aprovado'").get(e.id);
    if (faltam === 0) notificar(e.aluno_id, 'conclusao', 'Parabéns! Todos os 4 documentos do estágio foram aprovados. Checklist concluído.', linkAluno());
    return e.id;
  });

  res.json(buscarEstagio(id));
});

// Professor devolve para correção
router.post('/:id/documentos/:tipo/devolver', professor, (req, res) => {
  const motivo = String(req.body?.motivo ?? '').trim();
  if (!motivo) throw new ErroApi(400, 'Informe o motivo da devolução.', 'motivo');
  if (motivo.length > 500) throw new ErroApi(400, 'O motivo deve ter no máximo 500 caracteres.', 'motivo');

  const id = transacao(() => {
    const e = estagioDoUsuario(req.params.id, req.usuario);
    const d = documentoDoEstagio(e.id, req.params.tipo);
    if (d.status !== 'aguardando_professor') throw new ErroApi(409, 'Só é possível devolver documentos que chegaram à etapa do professor.');

    db.prepare(`
      UPDATE documentos
         SET status = 'devolvido', observacao = ?, atualizado_em = ${AGORA}
       WHERE id = ?`
    ).run(motivo, d.id);

    notificar(e.aluno_id, 'devolucao', `Documento devolvido (${d.codigo}): "${motivo}"`, linkAluno(d.tipo_id));
    return e.id;
  });

  res.json(buscarEstagio(id));
});

// Download: os arquivos não ficam públicos, só o aluno e o professor do estágio acessam
router.get('/:id/documentos/:tipo/arquivo/:quem', autenticar, (req, res, next) => {
  const e = estagioDoUsuario(req.params.id, req.usuario);
  const d = documentoDoEstagio(e.id, req.params.tipo);
  const nome = { aluno: d.arquivo_aluno, professor: d.arquivo_professor }[req.params.quem];
  if (!nome || !existsSync(join(pastaUploads, nome))) throw new ErroApi(404, 'Arquivo não encontrado.');

  res.set('X-Content-Type-Options', 'nosniff');
  res.sendFile(nome, {
    root: pastaUploads,
    headers: { 'Content-Disposition': `inline; filename="${d.tipo_id}-${req.params.quem}${extname(nome)}"` },
  }, (erro) => { if (erro && !res.headersSent) next(erro); });
});

export default router;
