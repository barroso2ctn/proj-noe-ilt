import { Router } from 'express';
import { db, transacao } from '../db/index.js';
import { ErroApi } from '../erros.js';
import { autenticar, exigirPapel } from '../middlewares/autenticacao.js';
import { notificar, linkAluno, linkProfessor } from '../services/notificacoes.js';
import { buscarEstagio, listarEstagios, estagioDoUsuario } from '../services/estagios.js';

const router = Router();
const aluno = [autenticar, exigirPapel('aluno')];
const professor = [autenticar, exigirPapel('professor')];

// Professor recebe os orientandos dele; aluno recebe o próprio estágio (lista de 0 ou 1)
router.get('/', autenticar, (req, res) => {
  if (req.usuario.papel === 'admin') throw new ErroApi(403, 'Você não tem permissão para esta ação.');
  res.json(listarEstagios(req.usuario));
});

router.get('/:id', autenticar, (req, res) => {
  const e = estagioDoUsuario(req.params.id, req.usuario);
  res.json(buscarEstagio(e.id));
});

// Professor vincula um orientando
router.post('/', professor, (req, res) => {
  const matricula = String(req.body?.alunoMatricula ?? '').trim();
  const empresa = String(req.body?.empresa ?? '').trim();
  if (!matricula) throw new ErroApi(400, 'Informe a matrícula do aluno.', 'alunoMatricula');
  if (!empresa) throw new ErroApi(400, 'Informe a empresa concedente.', 'empresa');
  if (empresa.length > 200) throw new ErroApi(400, 'O nome da empresa deve ter no máximo 200 caracteres.', 'empresa');

  const id = transacao(() => {
    const al = db.prepare("SELECT id FROM usuarios WHERE matricula = ? AND papel = 'aluno' AND situacao = 'ativo'").get(matricula);
    if (!al) throw new ErroApi(404, 'Nenhum orientando cadastrado com esta matrícula. Peça ao aluno para se cadastrar primeiro.', 'alunoMatricula');
    if (db.prepare('SELECT 1 FROM estagios WHERE aluno_id = ?').get(al.id)) {
      throw new ErroApi(409, 'Este aluno já possui um vínculo de estágio registrado.', 'alunoMatricula');
    }

    const { lastInsertRowid } = db
      .prepare('INSERT INTO estagios (aluno_id, professor_id, empresa) VALUES (?, ?, ?)')
      .run(al.id, req.usuario.id, empresa);
    db.prepare('INSERT INTO documentos (estagio_id, tipo_id) SELECT ?, id FROM tipos_documento').run(lastInsertRowid);

    db.prepare("UPDATE solicitacoes SET status = 'cancelada' WHERE aluno_id = ? AND status = 'pendente'").run(al.id);

    notificar(al.id, 'convite', `${req.usuario.nome} enviou um convite de orientação de estágio (${empresa}).`, linkAluno());
    return Number(lastInsertRowid);
  });

  res.status(201).json(buscarEstagio(id));
});

// Aluno aceita o convite
router.post('/:id/aceitar', aluno, (req, res) => {
  const id = transacao(() => {
    const e = estagioDoUsuario(req.params.id, req.usuario);
    if (e.status !== 'pendente') throw new ErroApi(409, 'Este convite já foi aceito.');
    db.prepare("UPDATE estagios SET status = 'ativo' WHERE id = ?").run(e.id);
    notificar(e.professor_id, 'aceite', `${req.usuario.nome} aceitou o convite de orientação de estágio.`, linkProfessor(e.id));
    return e.id;
  });
  res.json(buscarEstagio(id));
});

export default router;
