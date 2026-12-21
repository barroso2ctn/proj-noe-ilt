import { Router } from 'express';
import { db } from '../db/index.js';
import { ErroApi } from '../erros.js';
import { autenticar } from '../middlewares/autenticacao.js';

const router = Router();

// PROVISÓRIO: login só por matrícula. A verificação da senha entra no passo 4.
router.post('/login', (req, res) => {
  const matricula = String(req.body?.matricula ?? '').trim();
  const usuario = db
    .prepare('SELECT id, nome, matricula, email, papel, situacao FROM usuarios WHERE matricula = ?')
    .get(matricula);

  if (!usuario) throw new ErroApi(404, 'Matrícula não encontrada. Verifique o número ou faça seu cadastro.', 'matricula');
  if (usuario.situacao === 'pendente') throw new ErroApi(403, 'Seu cadastro ainda aguarda aprovação da coordenação.');
  if (usuario.situacao === 'recusado') throw new ErroApi(403, 'Seu cadastro não foi aprovado. Procure a coordenação.');
  res.json(usuario);
});

router.get('/eu', autenticar, (req, res) => res.json(req.usuario));

export default router;
