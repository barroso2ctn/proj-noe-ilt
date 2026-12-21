import { db } from '../db/index.js';

export function notificar(usuarioId, tipo, texto, link = null) {
  db.prepare('INSERT INTO notificacoes (usuario_id, tipo, texto, link) VALUES (?, ?, ?, ?)')
    .run(usuarioId, tipo, texto, link);
}

// Rotas do front (React) para onde cada notificação leva
export const linkProfessor = (estagioId, tipo) =>
  `/professor/estagios/${estagioId}${tipo ? `#doc-${tipo}` : ''}`;

export const linkAluno = (tipo) => `/aluno/estagio${tipo ? `#doc-${tipo}` : ''}`;
