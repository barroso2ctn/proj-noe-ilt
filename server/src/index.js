import express from 'express';
import { existsSync, unlink } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ErroApi } from './erros.js';
import auth from './routes/auth.js';
import usuarios from './routes/usuarios.js';
import estagios from './routes/estagios.js';
import documentos from './routes/documentos.js';
import certificados from './routes/certificados.js';
import formularios, { perfil } from './routes/formularios.js';
import modelos from './routes/modelos.js';
import notificacoes from './routes/notificacoes.js';
import solicitacoes from './routes/solicitacoes.js';

const app = express();
app.use(express.json());

app.use('/api', auth);
app.use('/api', usuarios);
app.use('/api/estagios', estagios);
app.use('/api/estagios', documentos);
app.use('/api/estagios', certificados);
app.use('/api/estagios', formularios);
app.use('/api', perfil);
app.use('/api/modelos', modelos);
app.use('/api/notificacoes', notificacoes);
app.use('/api', solicitacoes);

app.use('/api', (req, res) => res.status(404).json({ erro: 'Rota não encontrada.' }));

// Front: serve o build do React (client/dist), se ele existir
const pastaFront = fileURLToPath(new URL('../../client/dist', import.meta.url));
const temFront = existsSync(join(pastaFront, 'index.html'));

if (temFront) {
  app.use(express.static(pastaFront));
  // As rotas do React Router (/login, /aluno/estagio...) não existem no disco: devolve o index.html
  app.use((req, res, next) => {
    if (!['GET', 'HEAD'].includes(req.method) || extname(req.path)) return next();
    res.sendFile('index.html', { root: pastaFront });
  });
}

// Tratamento de erros num lugar só
app.use((erro, req, res, next) => {
  if (req.file) unlink(req.file.path, () => {}); // a requisição falhou: não deixa o arquivo órfão

  if (erro instanceof ErroApi) return res.status(erro.status).json({ erro: erro.message, campo: erro.campo });
  if (erro.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ erro: 'Arquivo maior que 10 MB.', campo: 'arquivo' });
  if (erro.name === 'MulterError') return res.status(400).json({ erro: 'Envio de arquivo inválido.', campo: 'arquivo' });
  if (erro.type === 'entity.parse.failed') return res.status(400).json({ erro: 'JSON inválido.' });

  console.error(erro);
  res.status(500).json({ erro: 'Erro interno no servidor.' });
});

// Só em 127.0.0.1: o sistema é local e ainda não tem senha no login (passo 4)
const porta = process.env.PORT || 3333;
app.listen(porta, '127.0.0.1', () => {
  console.log(temFront
    ? `Sistema rodando em http://localhost:${porta}`
    : `API rodando em http://localhost:${porta}/api (sem o front: rode "npm run build" na raiz)`);
});
