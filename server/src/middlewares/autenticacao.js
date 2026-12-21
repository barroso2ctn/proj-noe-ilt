import { db } from '../db/index.js';
import { ErroApi } from '../erros.js';

// PROVISÓRIO: identifica o usuário pela matrícula enviada no cabeçalho X-Matricula,
// sem verificar senha. No passo 4 este middleware passa a ler a sessão do cookie;
// as rotas continuam recebendo req.usuario e não precisam mudar.
export function autenticar(req, res, next) {
  const usuario = db
    .prepare('SELECT id, nome, matricula, email, papel, situacao FROM usuarios WHERE matricula = ?')
    .get(req.get('X-Matricula') ?? '');

  if (!usuario || usuario.situacao !== 'ativo') {
    throw new ErroApi(401, 'Sessão inválida. Faça login novamente.');
  }
  req.usuario = usuario;
  next();
}

export function exigirPapel(papel) {
  return (req, res, next) => {
    if (req.usuario.papel !== papel) throw new ErroApi(403, 'Você não tem permissão para esta ação.');
    next();
  };
}
