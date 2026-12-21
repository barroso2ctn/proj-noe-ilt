import { Router } from 'express';
import { existsSync } from 'node:fs';
import { extname, join } from 'node:path';
import { db, transacao } from '../db/index.js';
import { ErroApi } from '../erros.js';
import { autenticar, exigirPapel } from '../middlewares/autenticacao.js';
import { receberArquivo, pastaUploads } from '../middlewares/upload.js';
import { notificar, linkAluno, linkProfessor } from '../services/notificacoes.js';
import { buscarEstagio, estagioDoUsuario, certificadoDoEstagio } from '../services/estagios.js';

const router = Router();
const aluno = [autenticar, exigirPapel('aluno')];
const professor = [autenticar, exigirPapel('professor')];

const AGORA = "strftime('%Y-%m-%dT%H:%M:%fZ', 'now')";

function certificadoPendente(estagioId, id) {
  const c = certificadoDoEstagio(estagioId, id);
  if (c.status !== 'pendente') throw new ErroApi(409, 'Este certificado já foi avaliado.');
  return c;
}

// Aluno envia o certificado. As horas só entram na conta depois que o professor aprovar.
router.post('/:id/certificados', aluno, receberArquivo, (req, res) => {
  const titulo = String(req.body?.titulo ?? '').trim();
  const descricao = String(req.body?.descricao ?? '').trim();
  const horasTexto = String(req.body?.horas ?? '').trim();
  const horas = Number(horasTexto);

  if (!titulo) throw new ErroApi(400, 'Informe o nome do certificado.', 'titulo');
  if (titulo.length > 150) throw new ErroApi(400, 'O nome deve ter no máximo 150 caracteres.', 'titulo');
  if (!/^\d+$/.test(horasTexto) || horas < 1 || horas > 300) throw new ErroApi(400, 'Informe um número inteiro de horas entre 1 e 300.', 'horas');
  if (!descricao) throw new ErroApi(400, 'Escreva as informações sobre o certificado.', 'descricao');
  if (descricao.length > 1000) throw new ErroApi(400, 'As informações devem ter no máximo 1000 caracteres.', 'descricao');
  if (!req.file) throw new ErroApi(400, 'Anexe o arquivo do certificado.', 'arquivo');

  const id = transacao(() => {
    const e = estagioDoUsuario(req.params.id, req.usuario);
    if (e.status !== 'ativo') throw new ErroApi(409, 'Aceite o vínculo antes de enviar certificados.');

    const { lastInsertRowid } = db
      .prepare('INSERT INTO certificados (estagio_id, titulo, descricao, horas, arquivo) VALUES (?, ?, ?, ?, ?)')
      .run(e.id, titulo, descricao, horas, req.file.filename);

    notificar(e.professor_id, 'envio',
      `${req.usuario.nome} enviou o certificado "${titulo}" (${horas}h) para sua aprovação.`,
      linkProfessor(e.id, `cert-${lastInsertRowid}`));
    return e.id;
  });

  res.status(201).json(buscarEstagio(id));
});

router.post('/:id/certificados/:certificado/aprovar', professor, (req, res) => {
  const id = transacao(() => {
    const e = estagioDoUsuario(req.params.id, req.usuario);
    const c = certificadoPendente(e.id, req.params.certificado);
    const total = Math.min(300, e.horas_cumpridas + c.horas);

    db.prepare(`UPDATE certificados SET status = 'aprovado', avaliado_em = ${AGORA} WHERE id = ?`).run(c.id);
    db.prepare('UPDATE estagios SET horas_cumpridas = ? WHERE id = ?').run(total, e.id);

    notificar(e.aluno_id, 'aprovacao',
      `${req.usuario.nome} aprovou o certificado "${c.titulo}" (+${c.horas}h). Você está com ${total}h de ${e.horas_meta}h.`,
      linkAluno(`cert-${c.id}`));
    if (e.horas_cumpridas < e.horas_meta && total >= e.horas_meta) {
      notificar(e.aluno_id, 'horas', `Você atingiu a carga horária obrigatória (${total}h de ${e.horas_meta}h).`, linkAluno());
    }
    return e.id;
  });

  res.json(buscarEstagio(id));
});

router.post('/:id/certificados/:certificado/recusar', professor, (req, res) => {
  const motivo = String(req.body?.motivo ?? '').trim();
  if (!motivo) throw new ErroApi(400, 'Informe o motivo da recusa.', 'motivo');
  if (motivo.length > 500) throw new ErroApi(400, 'O motivo deve ter no máximo 500 caracteres.', 'motivo');

  const id = transacao(() => {
    const e = estagioDoUsuario(req.params.id, req.usuario);
    const c = certificadoPendente(e.id, req.params.certificado);

    db.prepare(`UPDATE certificados SET status = 'recusado', observacao = ?, avaliado_em = ${AGORA} WHERE id = ?`).run(motivo, c.id);

    notificar(e.aluno_id, 'devolucao', `Certificado recusado ("${c.titulo}"): "${motivo}"`, linkAluno(`cert-${c.id}`));
    return e.id;
  });

  res.json(buscarEstagio(id));
});

router.get('/:id/certificados/:certificado/arquivo', autenticar, (req, res, next) => {
  const e = estagioDoUsuario(req.params.id, req.usuario);
  const c = certificadoDoEstagio(e.id, req.params.certificado);
  if (!existsSync(join(pastaUploads, c.arquivo))) throw new ErroApi(404, 'Arquivo não encontrado.');

  res.set('X-Content-Type-Options', 'nosniff');
  res.sendFile(c.arquivo, {
    root: pastaUploads,
    headers: { 'Content-Disposition': `inline; filename="certificado-${c.id}${extname(c.arquivo)}"` },
  }, (erro) => { if (erro && !res.headersSent) next(erro); });
});

export default router;
