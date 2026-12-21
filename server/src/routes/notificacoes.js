import { Router } from 'express';
import { db } from '../db/index.js';
import { ErroApi } from '../erros.js';
import { autenticar } from '../middlewares/autenticacao.js';

const router = Router();
router.use(autenticar);

router.get('/', (req, res) => {
  const linhas = db.prepare(`
    SELECT id, tipo, texto, link, lida, criada_em AS criadaEm
      FROM notificacoes
     WHERE usuario_id = ?
     ORDER BY id DESC`).all(req.usuario.id);
  res.json(linhas.map((n) => ({ ...n, lida: n.lida === 1 })));
});

router.post('/lidas', (req, res) => {
  db.prepare('UPDATE notificacoes SET lida = 1 WHERE usuario_id = ?').run(req.usuario.id);
  res.status(204).end();
});

router.post('/:id/lida', (req, res) => {
  const { changes } = db
    .prepare('UPDATE notificacoes SET lida = 1 WHERE id = ? AND usuario_id = ?')
    .run(Number(req.params.id) || 0, req.usuario.id);
  if (!changes) throw new ErroApi(404, 'Notificação não encontrada.');
  res.status(204).end();
});

export default router;
