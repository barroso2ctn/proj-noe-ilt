import { Router } from 'express';
import { db, transacao } from '../db/index.js';
import { ErroApi } from '../erros.js';
import { autenticar, exigirPapel } from '../middlewares/autenticacao.js';
import { notificar, linkAluno } from '../services/notificacoes.js';

const router = Router();
const aluno = [autenticar, exigirPapel('aluno')];
const professor = [autenticar, exigirPapel('professor')];

const LINK_PEDIDOS = '/professor/orientandos';

function pendenteDoProfessor(id, professorId) {
  const s = db.prepare('SELECT * FROM solicitacoes WHERE id = ? AND professor_id = ?').get(Number(id) || 0, professorId);
  if (!s) throw new ErroApi(404, 'Pedido de orientação não encontrado.');
  if (s.status !== 'pendente') throw new ErroApi(409, 'Este pedido já foi respondido ou cancelado.');
  return s;
}

// Professores que o discente pode escolher
router.get('/orientadores', aluno, (req, res) => {
  res.json(db.prepare("SELECT id, nome FROM usuarios WHERE papel = 'professor' AND situacao = 'ativo' ORDER BY nome").all());
});

// Aluno recebe o último pedido dele (ou null); professor recebe os pedidos em aberto pra ele
router.get('/solicitacoes', autenticar, (req, res) => {
  if (req.usuario.papel === 'aluno') {
    const s = db.prepare(`
      SELECT s.*, p.nome AS professor_nome
        FROM solicitacoes s JOIN usuarios p ON p.id = s.professor_id
       WHERE s.aluno_id = ?
       ORDER BY s.id DESC LIMIT 1`).get(req.usuario.id);
    return res.json({
      pedido: s ? { id: s.id, empresa: s.empresa, status: s.status, motivo: s.motivo, professor: { id: s.professor_id, nome: s.professor_nome } } : null,
    });
  }
  if (req.usuario.papel !== 'professor') throw new ErroApi(403, 'Você não tem permissão para esta ação.');

  const linhas = db.prepare(`
    SELECT s.id, s.empresa, s.criada_em, a.nome, a.matricula, a.email
      FROM solicitacoes s JOIN usuarios a ON a.id = s.aluno_id
     WHERE s.professor_id = ? AND s.status = 'pendente'
     ORDER BY s.id`).all(req.usuario.id);
  res.json(linhas.map((s) => ({
    id: s.id,
    empresa: s.empresa,
    criadaEm: s.criada_em,
    aluno: { nome: s.nome, matricula: s.matricula, email: s.email },
  })));
});

router.post('/solicitacoes', aluno, (req, res) => {
  const professorId = Number(req.body?.professorId) || 0;
  const empresa = String(req.body?.empresa ?? '').trim();
  if (!professorId) throw new ErroApi(400, 'Escolha um orientador.', 'professorId');
  if (!empresa) throw new ErroApi(400, 'Informe a empresa onde você vai estagiar.', 'empresa');
  if (empresa.length > 200) throw new ErroApi(400, 'O nome da empresa deve ter no máximo 200 caracteres.', 'empresa');

  transacao(() => {
    if (!db.prepare("SELECT 1 FROM usuarios WHERE id = ? AND papel = 'professor' AND situacao = 'ativo'").get(professorId)) {
      throw new ErroApi(404, 'Orientador não encontrado.', 'professorId');
    }
    if (db.prepare('SELECT 1 FROM estagios WHERE aluno_id = ?').get(req.usuario.id)) {
      throw new ErroApi(409, 'Você já possui um vínculo de estágio.');
    }
    if (db.prepare("SELECT 1 FROM solicitacoes WHERE aluno_id = ? AND status = 'pendente'").get(req.usuario.id)) {
      throw new ErroApi(409, 'Você já tem um pedido aguardando resposta. Cancele antes de pedir a outro professor.');
    }
    db.prepare('INSERT INTO solicitacoes (aluno_id, professor_id, empresa) VALUES (?, ?, ?)').run(req.usuario.id, professorId, empresa);
    notificar(professorId, 'convite', `${req.usuario.nome} pediu para ser seu orientando (${empresa}).`, LINK_PEDIDOS);
  });

  res.status(201).end();
});

router.post('/solicitacoes/:id/cancelar', aluno, (req, res) => {
  const { changes } = db
    .prepare("UPDATE solicitacoes SET status = 'cancelada' WHERE id = ? AND aluno_id = ? AND status = 'pendente'")
    .run(Number(req.params.id) || 0, req.usuario.id);
  if (!changes) throw new ErroApi(409, 'Este pedido já foi respondido ou cancelado.');
  res.status(204).end();
});

router.post('/solicitacoes/:id/aceitar', professor, (req, res) => {
  transacao(() => {
    const s = pendenteDoProfessor(req.params.id, req.usuario.id);
    if (db.prepare('SELECT 1 FROM estagios WHERE aluno_id = ?').get(s.aluno_id)) {
      throw new ErroApi(409, 'Este aluno já possui um vínculo de estágio.');
    }

    // foi o aluno que pediu, então o estágio já nasce ativo (não precisa de convite)
    const { lastInsertRowid } = db
      .prepare("INSERT INTO estagios (aluno_id, professor_id, empresa, status) VALUES (?, ?, ?, 'ativo')")
      .run(s.aluno_id, req.usuario.id, s.empresa);
    db.prepare('INSERT INTO documentos (estagio_id, tipo_id) SELECT ?, id FROM tipos_documento').run(lastInsertRowid);
    db.prepare("UPDATE solicitacoes SET status = 'aceita' WHERE id = ?").run(s.id);
    notificar(s.aluno_id, 'aceite', `${req.usuario.nome} aceitou ser seu orientador. Seu checklist está liberado.`, linkAluno());
  });

  res.status(204).end();
});

router.post('/solicitacoes/:id/recusar', professor, (req, res) => {
  const motivo = String(req.body?.motivo ?? '').trim();
  if (!motivo) throw new ErroApi(400, 'Informe o motivo da recusa.', 'motivo');
  if (motivo.length > 500) throw new ErroApi(400, 'O motivo deve ter no máximo 500 caracteres.', 'motivo');

  transacao(() => {
    const s = pendenteDoProfessor(req.params.id, req.usuario.id);
    db.prepare("UPDATE solicitacoes SET status = 'recusada', motivo = ? WHERE id = ?").run(motivo, s.id);
    notificar(s.aluno_id, 'devolucao', `${req.usuario.nome} não aceitou o seu pedido de orientação: "${motivo}"`, linkAluno());
  });

  res.status(204).end();
});

export default router;
