import { Router } from 'express';
import { db, transacao } from '../db/index.js';
import { ErroApi } from '../erros.js';
import { autenticar, exigirPapel } from '../middlewares/autenticacao.js';
import { notificar } from '../services/notificacoes.js';

const router = Router();

// Valida os dados de uma conta nova. Serve pro cadastro público e pra criação pela coordenação.
function validarConta(corpo) {
  const nome = String(corpo.nome ?? '').trim().replace(/\s+/g, ' ');
  const matricula = String(corpo.matricula ?? '').trim().toUpperCase();
  const email = String(corpo.email ?? '').trim().toLowerCase();

  if (nome.length < 5 || !nome.includes(' ')) throw new ErroApi(400, 'Informe o nome completo (nome e sobrenome).', 'nome');
  if (nome.length > 100) throw new ErroApi(400, 'O nome deve ter no máximo 100 caracteres.', 'nome');
  if (!/^[A-Z0-9]{4,20}$/.test(matricula)) throw new ErroApi(400, 'Informe a matrícula (4 a 20 letras ou números, sem espaços).', 'matricula');
  if (!/^[a-z0-9._%+-]+@([a-z0-9-]+\.)*unifesspa\.edu\.br$/.test(email)) throw new ErroApi(400, 'Use o e-mail institucional (@unifesspa.edu.br).', 'email');

  if (db.prepare('SELECT 1 FROM usuarios WHERE matricula = ?').get(matricula)) {
    throw new ErroApi(409, 'Já existe um cadastro com esta matrícula.', 'matricula');
  }
  if (db.prepare('SELECT 1 FROM usuarios WHERE email = ?').get(email)) {
    throw new ErroApi(409, 'Este e-mail já está cadastrado.', 'email');
  }
  return { nome, matricula, email };
}

// PROVISÓRIO: as contas nascem sem senha (senha_hash vazio). A senha entra no passo 4.
function inserirConta({ nome, matricula, email }, papel, situacao) {
  const { lastInsertRowid } = db
    .prepare("INSERT INTO usuarios (nome, matricula, email, senha_hash, papel, situacao) VALUES (?, ?, ?, '', ?, ?)")
    .run(nome, matricula, email, papel, situacao);
  return { id: Number(lastInsertRowid), nome, matricula, email, papel, situacao };
}

// Cadastro público de orientador ou orientando
router.post('/usuarios', (req, res) => {
  const corpo = req.body ?? {};
  const papel = String(corpo.papel ?? '');

  // 'admin' fica de fora de propósito: só a coordenação cria outro coordenador
  if (!['professor', 'aluno'].includes(papel)) throw new ErroApi(400, 'Escolha se o cadastro é de orientador ou orientando.', 'papel');

  const criado = transacao(() => {
    const dados = validarConta(corpo);
    const conta = inserirConta(dados, papel, papel === 'professor' ? 'pendente' : 'ativo');
    if (conta.situacao === 'pendente') {
      for (const admin of db.prepare("SELECT id FROM usuarios WHERE papel = 'admin' AND situacao = 'ativo'").all()) {
        notificar(admin.id, 'info', `${conta.nome} se cadastrou como orientador e aguarda aprovação.`, '/admin/orientadores');
      }
    }
    return conta;
  });

  res.status(201).json(criado);
});

// ---- Coordenação: aprovação de orientadores ----

const admin = [autenticar, exigirPapel('admin')];

router.get('/admin/orientadores', admin, (req, res) => {
  const situacao = String(req.query.situacao ?? 'pendente');
  if (!['pendente', 'ativo', 'recusado'].includes(situacao)) throw new ErroApi(400, 'Situação inválida.');
  res.json(db.prepare(`
    SELECT id, nome, matricula, email, situacao, criado_em AS criadoEm
      FROM usuarios
     WHERE papel = 'professor' AND situacao = ?
     ORDER BY criado_em`).all(situacao));
});

function decidir(novaSituacao) {
  return (req, res) => {
    const id = Number(req.params.id) || 0;
    const { changes } = db
      .prepare("UPDATE usuarios SET situacao = ? WHERE id = ? AND papel = 'professor' AND situacao = 'pendente'")
      .run(novaSituacao, id);
    if (!changes) throw new ErroApi(404, 'Não há orientador pendente com esse id.');
    res.json({ id, situacao: novaSituacao });
  };
}

router.post('/admin/orientadores/:id/aprovar', admin, decidir('ativo'));
router.post('/admin/orientadores/:id/recusar', admin, decidir('recusado'));

// ---- Coordenação: criação de contas ----

router.post('/admin/usuarios', admin, (req, res) => {
  const corpo = req.body ?? {};
  const papel = String(corpo.papel ?? '');
  if (!['professor', 'admin'].includes(papel)) throw new ErroApi(400, 'Escolha se a conta é de professor ou de coordenador.', 'papel');

  // criada pela coordenação, a conta já nasce ativa
  res.status(201).json(transacao(() => inserirConta(validarConta(corpo), papel, 'ativo')));
});

router.get('/admin/coordenadores', admin, (req, res) => {
  res.json(db.prepare(`
    SELECT id, nome, matricula, email, situacao, criado_em AS criadoEm
      FROM usuarios
     WHERE papel = 'admin' AND situacao = 'ativo'
     ORDER BY criado_em`).all());
});

export default router;
