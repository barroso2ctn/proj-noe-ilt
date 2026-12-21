const express = require('express');
const multer = require('multer');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3001;

const UPLOADS_DIR = path.join(__dirname, 'uploads');
const DB_FILE = path.join(__dirname, 'db.json');

const HORAS_META = 170;
const HORAS_MAXIMO = 300;
const TAMANHO_MAXIMO_ARQUIVO = 10 * 1024 * 1024; // 10 MB
const EXTENSOES_PERMITIDAS = ['.pdf', '.doc', '.docx', '.png', '.jpg', '.jpeg'];

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// ---------------------------------------------------------------------------
// Dados iniciais
// ---------------------------------------------------------------------------

const DOCUMENTOS_BASE = [
  { id: 'anexo1', codigo: 'Anexo I', titulo: 'Termo de Compromisso de Estágio', fase: 'Início do Estágio' },
  { id: 'anexo2', codigo: 'Anexo II', titulo: 'Plano de Atividades do Estágio', fase: 'Início do Estágio' },
  { id: 'anexo4', codigo: 'Anexo IV', titulo: 'Ficha de Horas (Registro de Frequência)', fase: 'Encerramento' },
  { id: 'anexo3', codigo: 'Anexo III', titulo: 'Relatório Final de Estágio', fase: 'Encerramento' }
];

function novosDocumentos() {
  return DOCUMENTOS_BASE.map(doc => ({
    ...doc,
    alunoAssinou: false,
    empresaAssinou: false,
    profAssinou: false,
    devolvido: false,
    arquivoAluno: '',
    arquivoProf: '',
    observacao: ''
  }));
}

function minutosAtras(min) {
  return new Date(Date.now() - min * 60 * 1000).toISOString();
}

function criarBancoInicial() {
  const docsGabriel = novosDocumentos();
  Object.assign(docsGabriel[0], { alunoAssinou: true, empresaAssinou: true, profAssinou: true });
  Object.assign(docsGabriel[1], { alunoAssinou: true, empresaAssinou: true });

  return {
    users: [
      { matricula: 'PROF01', nome: 'Prof. Orientador FACSI', role: 'professor', email: 'orientador@unifesspa.edu.br' },
      { matricula: '2021001', nome: 'Gabriel Martins Silva', role: 'aluno', email: 'gabriel.silva@unifesspa.edu.br' },
      { matricula: '2021002', nome: 'Camila Ferreira Santos', role: 'aluno', email: 'camila.santos@unifesspa.edu.br' },
      { matricula: '2022003', nome: 'Lucas Andrade Oliveira', role: 'aluno', email: 'lucas.oliveira@unifesspa.edu.br' }
    ],
    estagios: [
      {
        id: 'est-1',
        alunoMatricula: '2021001',
        alunoNome: 'Gabriel Martins Silva',
        profMatricula: 'PROF01',
        empresa: 'Secretaria de Tecnologia — Marabá',
        modalidade: 'Obrigatório',
        statusVinculo: 'ativo',
        horasCumpridas: 85,
        horasMeta: HORAS_META,
        documentos: docsGabriel
      },
      {
        id: 'est-2',
        alunoMatricula: '2021002',
        alunoNome: 'Camila Ferreira Santos',
        profMatricula: 'PROF01',
        empresa: 'Vale S.A. (Setor de TI)',
        modalidade: 'Obrigatório',
        statusVinculo: 'pendente',
        horasCumpridas: 0,
        horasMeta: HORAS_META,
        documentos: novosDocumentos()
      }
    ],
    notificacoes: [
      { id: 'n1', destinoMatricula: 'PROF01', texto: 'Gabriel Martins Silva enviou o Anexo II assinado por ele e pela empresa. Liberado para sua assinatura.', tipo: 'envio', link: 'professor-revisao.html?id=est-1#doc-anexo2', data: minutosAtras(45), lida: false },
      { id: 'n2', destinoMatricula: '2021002', texto: 'Prof. Orientador FACSI enviou um convite de orientação de estágio (Vale S.A. (Setor de TI)).', tipo: 'convite', link: 'aluno-estagio.html', data: minutosAtras(240), lida: false },
      { id: 'n3', destinoMatricula: '2021001', texto: 'Prof. Orientador assinou e aprovou o Anexo I (Termo de Compromisso de Estágio).', tipo: 'aprovacao', link: 'aluno-estagio.html#doc-anexo1', data: minutosAtras(60 * 26), lida: true },
      { id: 'n4', destinoMatricula: 'PROF01', texto: 'Gabriel Martins Silva aceitou o convite de orientação de estágio.', tipo: 'aceite', link: 'professor-revisao.html?id=est-1', data: minutosAtras(60 * 50), lida: true }
    ]
  };
}

// ---------------------------------------------------------------------------
// Persistência em db.json
// ---------------------------------------------------------------------------

function readDB() {
  if (!fs.existsSync(DB_FILE)) {
    writeDB(criarBancoInicial());
  }
  return JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
}

function writeDB(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
}

// tipo: convite | aceite | envio | aprovacao | devolucao | horas | conclusao (define ícone/cor no front)
// link: página que a notificação abre ao ser clicada
function addNotificacao(db, destinoMatricula, texto, tipo = 'info', link = '') {
  db.notificacoes.unshift({
    id: 'n-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
    destinoMatricula,
    texto,
    tipo,
    link,
    data: new Date().toISOString(),
    lida: false
  });
}

// Links usados nas notificações (o #doc-... rola a página até o documento)
function linkProfessor(est, doc) {
  return `professor-revisao.html?id=${encodeURIComponent(est.id)}${doc ? '#doc-' + doc.id : ''}`;
}

function linkAluno(doc) {
  return `aluno-estagio.html${doc ? '#doc-' + doc.id : ''}`;
}

// ---------------------------------------------------------------------------
// Upload (Multer) com restrição de tipo e tamanho
// ---------------------------------------------------------------------------

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOADS_DIR),
  filename: (req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}_${safeName}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: TAMANHO_MAXIMO_ARQUIVO },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (EXTENSOES_PERMITIDAS.includes(ext)) return cb(null, true);
    cb(new Error(`Tipo de arquivo não permitido. Use: ${EXTENSOES_PERMITIDAS.join(', ')}.`));
  }
});

// Recebe o campo "arquivo" (opcional) e devolve erros do Multer como JSON
function receberArquivo(req, res, next) {
  upload.single('arquivo')(req, res, err => {
    if (!err) return next();
    const msg = err.code === 'LIMIT_FILE_SIZE' ? 'Arquivo maior que 10 MB.' : err.message;
    res.status(400).json({ error: msg });
  });
}

// ---------------------------------------------------------------------------
// Helpers das rotas
// ---------------------------------------------------------------------------

// Responde com erro e remove o arquivo já gravado, se houver
function falhar(req, res, status, mensagem) {
  if (req.file) fs.unlink(req.file.path, () => {});
  res.status(status).json({ error: mensagem });
}

// Usuário que está fazendo a requisição (enviado pelo front no cabeçalho X-Matricula)
function usuarioAtual(req, db) {
  const mat = (req.get('X-Matricula') || '').toUpperCase();
  return db.users.find(u => u.matricula.toUpperCase() === mat) || null;
}

// Carrega o estágio da URL e confere se o usuário atual tem o papel exigido nele
function carregarEstagio(req, res, db, papel) {
  const user = usuarioAtual(req, db);
  if (!user) {
    falhar(req, res, 401, 'Sessão inválida. Faça login novamente.');
    return null;
  }
  const est = db.estagios.find(e => e.id === req.params.id);
  if (!est) {
    falhar(req, res, 404, 'Estágio não encontrado.');
    return null;
  }
  const autorizado = papel === 'aluno'
    ? est.alunoMatricula === user.matricula
    : est.profMatricula === user.matricula;
  if (!autorizado) {
    falhar(req, res, 403, 'Você não tem permissão para esta ação neste estágio.');
    return null;
  }
  return { user, est };
}

function carregarDocumento(req, res, est) {
  const doc = est.documentos.find(d => d.id === req.params.docId);
  if (!doc) falhar(req, res, 404, 'Documento não encontrado.');
  return doc || null;
}

// ---------------------------------------------------------------------------
// Rotas
// ---------------------------------------------------------------------------

app.use(express.json());
app.use(express.static(__dirname));
app.use('/uploads', express.static(UPLOADS_DIR));

app.get('/', (req, res) => {
  res.redirect('/login.html');
});

// Leitura do estado completo (somente leitura)
app.get('/api/db', (req, res) => {
  res.json(readDB());
});

// Login simplificado por matrícula
app.post('/api/login', (req, res) => {
  const db = readDB();
  const mat = String(req.body.matricula || '').trim().toUpperCase();
  const user = db.users.find(u => u.matricula.toUpperCase() === mat);
  if (!user) return res.status(404).json({ error: 'Matrícula não encontrada. Verifique o número ou faça seu cadastro.' });
  res.json(user);
});

// Cadastro de orientador (professor) ou orientando (aluno)
app.post('/api/usuarios', (req, res) => {
  const db = readDB();
  const role = String(req.body.role || '');
  const nome = String(req.body.nome || '').trim().replace(/\s+/g, ' ');
  const matricula = String(req.body.matricula || '').trim().toUpperCase();
  const email = String(req.body.email || '').trim().toLowerCase();

  // Responde indicando qual campo está com problema (o front destaca o campo)
  const invalido = (campo, mensagem) => res.status(400).json({ error: mensagem, campo });

  if (!['professor', 'aluno'].includes(role)) return invalido('role', 'Escolha se o cadastro é de orientador ou orientando.');
  if (nome.length < 5 || !nome.includes(' ')) return invalido('nome', 'Informe o nome completo (nome e sobrenome).');
  if (nome.length > 100) return invalido('nome', 'O nome deve ter no máximo 100 caracteres.');
  if (!/^[A-Z0-9]{4,20}$/.test(matricula)) {
    return invalido('matricula', role === 'professor'
      ? 'Informe a matrícula SIAPE (4 a 20 letras ou números, sem espaços).'
      : 'Informe a matrícula (4 a 20 letras ou números, sem espaços).');
  }
  if (!/^[a-z0-9._%+-]+@([a-z0-9-]+\.)*unifesspa\.edu\.br$/.test(email)) {
    return invalido('email', 'Use seu e-mail institucional (@unifesspa.edu.br).');
  }
  if (db.users.some(u => u.matricula.toUpperCase() === matricula)) {
    return res.status(409).json({ error: 'Já existe um cadastro com esta matrícula. Use a tela de login.', campo: 'matricula' });
  }
  if (db.users.some(u => (u.email || '').toLowerCase() === email)) {
    return res.status(409).json({ error: 'Este e-mail já está cadastrado.', campo: 'email' });
  }

  const user = { matricula, nome, role, email };
  db.users.push(user);
  writeDB(db);
  res.status(201).json(user);
});

// Professor vincula um novo orientando
app.post('/api/estagios', (req, res) => {
  const db = readDB();
  const prof = usuarioAtual(req, db);
  if (!prof || prof.role !== 'professor') return falhar(req, res, 403, 'Apenas professores podem vincular orientandos.');

  const alunoMatricula = String(req.body.alunoMatricula || '').trim();
  const empresa = String(req.body.empresa || '').trim();
  if (!alunoMatricula || !empresa) return falhar(req, res, 400, 'Informe a matrícula do aluno e a empresa concedente.');

  const aluno = db.users.find(u => u.matricula === alunoMatricula && u.role === 'aluno');
  if (!aluno) return falhar(req, res, 404, 'Nenhum orientando cadastrado com esta matrícula. Peça ao aluno para se cadastrar primeiro.');
  if (db.estagios.some(e => e.alunoMatricula === alunoMatricula)) {
    return falhar(req, res, 409, 'Este aluno já possui um vínculo de estágio registrado.');
  }

  const est = {
    id: 'est-' + Date.now(),
    alunoMatricula: aluno.matricula,
    alunoNome: aluno.nome,
    profMatricula: prof.matricula,
    empresa,
    modalidade: 'Obrigatório',
    statusVinculo: 'pendente',
    horasCumpridas: 0,
    horasMeta: HORAS_META,
    documentos: novosDocumentos()
  };
  db.estagios.push(est);
  addNotificacao(db, aluno.matricula, `${prof.nome} enviou um convite de orientação de estágio (${empresa}).`, 'convite', linkAluno());
  writeDB(db);
  res.status(201).json(est);
});

// Aluno aceita o convite
app.post('/api/estagios/:id/aceitar', (req, res) => {
  const db = readDB();
  const ctx = carregarEstagio(req, res, db, 'aluno');
  if (!ctx) return;
  const { est } = ctx;

  if (est.statusVinculo !== 'pendente') return falhar(req, res, 409, 'Este convite já foi aceito.');
  est.statusVinculo = 'ativo';
  addNotificacao(db, est.profMatricula, `${est.alunoNome} aceitou o convite de orientação de estágio.`, 'aceite', linkProfessor(est));
  writeDB(db);
  res.json(est);
});

// Aluno atualiza as horas cumpridas
app.post('/api/estagios/:id/horas', (req, res) => {
  const db = readDB();
  const ctx = carregarEstagio(req, res, db, 'aluno');
  if (!ctx) return;
  const { est } = ctx;

  if (est.statusVinculo !== 'ativo') return falhar(req, res, 409, 'Aceite o vínculo antes de registrar horas.');
  const horas = Number(req.body.horas);
  if (!Number.isInteger(horas) || horas < 0 || horas > HORAS_MAXIMO) {
    return falhar(req, res, 400, `Informe um número inteiro de horas entre 0 e ${HORAS_MAXIMO}.`);
  }
  const atingiuMeta = est.horasCumpridas < est.horasMeta && horas >= est.horasMeta;
  est.horasCumpridas = horas;
  if (atingiuMeta) {
    addNotificacao(db, est.profMatricula, `${est.alunoNome} atingiu a carga horária obrigatória (${horas}h de ${est.horasMeta}h).`, 'horas', linkProfessor(est));
  }
  writeDB(db);
  res.json(est);
});

// Etapas 1 e 2: aluno envia o documento assinado por ele (e informa se a empresa já assinou)
app.post('/api/estagios/:id/documentos/:docId/enviar', receberArquivo, (req, res) => {
  const db = readDB();
  const ctx = carregarEstagio(req, res, db, 'aluno');
  if (!ctx) return;
  const { est } = ctx;
  const doc = carregarDocumento(req, res, est);
  if (!doc) return;

  if (est.statusVinculo !== 'ativo') return falhar(req, res, 409, 'Aceite o vínculo antes de enviar documentos.');
  if (doc.profAssinou) return falhar(req, res, 409, 'Este documento já foi aprovado pelo professor.');
  if (!req.file && (!doc.arquivoAluno || doc.devolvido)) {
    return falhar(req, res, 400, doc.devolvido
      ? 'Documento devolvido: envie um novo arquivo corrigido.'
      : 'Selecione um arquivo PDF ou DOC antes de enviar.');
  }

  const empresaAssinou = req.body.empresaAssinou === 'true';
  if (req.file) doc.arquivoAluno = `/uploads/${req.file.filename}`;
  doc.alunoAssinou = true;
  doc.empresaAssinou = empresaAssinou;
  doc.devolvido = false;
  doc.observacao = '';

  addNotificacao(db, est.profMatricula, empresaAssinou
    ? `${est.alunoNome} enviou o ${doc.codigo} assinado por ele e pela empresa. Liberado para sua assinatura.`
    : `${est.alunoNome} enviou o ${doc.codigo} (aguardando assinatura da empresa).`,
    'envio', linkProfessor(est, doc));
  writeDB(db);
  res.json(doc);
});

// Etapa 3: professor aprova e assina (só depois do aluno e da empresa)
app.post('/api/estagios/:id/documentos/:docId/aprovar', receberArquivo, (req, res) => {
  const db = readDB();
  const ctx = carregarEstagio(req, res, db, 'professor');
  if (!ctx) return;
  const { est } = ctx;
  const doc = carregarDocumento(req, res, est);
  if (!doc) return;

  if (doc.profAssinou) return falhar(req, res, 409, 'Este documento já foi aprovado.');
  if (!doc.alunoAssinou || !doc.empresaAssinou) {
    return falhar(req, res, 409, 'O professor só pode assinar depois do aluno e da empresa concedente.');
  }

  doc.profAssinou = true;
  doc.observacao = '';
  // Sem arquivo novo, o professor apenas valida digitalmente o PDF enviado pelo aluno
  doc.arquivoProf = req.file ? `/uploads/${req.file.filename}` : doc.arquivoAluno;

  addNotificacao(db, est.alunoMatricula, `Prof. Orientador assinou e aprovou o ${doc.codigo} (${doc.titulo}).`, 'aprovacao', linkAluno(doc));
  if (est.documentos.every(d => d.profAssinou)) {
    addNotificacao(db, est.alunoMatricula, 'Parabéns! Todos os 4 documentos do estágio foram aprovados. Checklist concluído.', 'conclusao', linkAluno());
  }
  writeDB(db);
  res.json(doc);
});

// Professor devolve o documento para correção
app.post('/api/estagios/:id/documentos/:docId/devolver', (req, res) => {
  const db = readDB();
  const ctx = carregarEstagio(req, res, db, 'professor');
  if (!ctx) return;
  const { est } = ctx;
  const doc = carregarDocumento(req, res, est);
  if (!doc) return;

  const motivo = String(req.body.motivo || '').trim();
  if (!motivo) return falhar(req, res, 400, 'Informe o motivo da devolução.');
  if (motivo.length > 500) return falhar(req, res, 400, 'O motivo deve ter no máximo 500 caracteres.');
  if (doc.profAssinou) return falhar(req, res, 409, 'Este documento já foi aprovado.');
  if (!doc.alunoAssinou || !doc.empresaAssinou) {
    return falhar(req, res, 409, 'Só é possível devolver documentos que chegaram à etapa do professor.');
  }

  doc.alunoAssinou = false;
  doc.empresaAssinou = false;
  doc.devolvido = true; // obriga o aluno a enviar um arquivo novo
  doc.observacao = motivo;

  addNotificacao(db, est.alunoMatricula, `Documento devolvido (${doc.codigo}): "${motivo}"`, 'devolucao', linkAluno(doc));
  writeDB(db);
  res.json(doc);
});

// Lista as notificações do usuário atual (usada pelo sininho, consultada a cada 10s)
app.get('/api/notificacoes', (req, res) => {
  const db = readDB();
  const user = usuarioAtual(req, db);
  if (!user) return falhar(req, res, 401, 'Sessão inválida. Faça login novamente.');
  res.json(db.notificacoes.filter(n => n.destinoMatricula === user.matricula));
});

// Marca uma notificação específica como lida
app.post('/api/notificacoes/:id/lida', (req, res) => {
  const db = readDB();
  const user = usuarioAtual(req, db);
  if (!user) return falhar(req, res, 401, 'Sessão inválida. Faça login novamente.');
  const notif = db.notificacoes.find(n => n.id === req.params.id && n.destinoMatricula === user.matricula);
  if (!notif) return falhar(req, res, 404, 'Notificação não encontrada.');
  notif.lida = true;
  writeDB(db);
  res.json(notif);
});

// Marca como lidas todas as notificações do usuário atual
app.post('/api/notificacoes/lidas', (req, res) => {
  const db = readDB();
  const user = usuarioAtual(req, db);
  if (!user) return falhar(req, res, 401, 'Sessão inválida. Faça login novamente.');
  db.notificacoes.forEach(n => {
    if (n.destinoMatricula === user.matricula) n.lida = true;
  });
  writeDB(db);
  res.json({ ok: true });
});

// Restaurar dados iniciais
app.post('/api/reset', (req, res) => {
  writeDB(criarBancoInicial());
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
  console.log(`Arquivos enviados serão salvos em: ${UPLOADS_DIR}`);
});
