import { db } from '../db/index.js';
import { ErroApi } from '../erros.js';

const SELECT_ESTAGIO = `
  SELECT e.*,
         a.nome AS aluno_nome, a.matricula AS aluno_matricula,
         p.nome AS professor_nome
    FROM estagios e
    JOIN usuarios a ON a.id = e.aluno_id
    JOIN usuarios p ON p.id = e.professor_id`;

function documentosDo(estagioId) {
  return db.prepare(`
    SELECT d.*, t.codigo, t.titulo, t.fase
      FROM documentos d
      JOIN tipos_documento t ON t.id = d.tipo_id
     WHERE d.estagio_id = ?
     ORDER BY t.ordem`).all(estagioId);
}

function certificadosDo(estagioId) {
  return db.prepare('SELECT * FROM certificados WHERE estagio_id = ? ORDER BY id DESC').all(estagioId)
    .map((c) => ({
      id: c.id,
      titulo: c.titulo,
      descricao: c.descricao,
      horas: c.horas,
      status: c.status,
      observacao: c.observacao,
      arquivo: `/api/estagios/${estagioId}/certificados/${c.id}/arquivo`,
      enviadoEm: c.enviado_em,
      avaliadoEm: c.avaliado_em,
    }));
}

function paraJson(e) {
  const url = (tipo, quem) => `/api/estagios/${e.id}/documentos/${tipo}/arquivo/${quem}`;
  return {
    id: e.id,
    empresa: e.empresa,
    modalidade: e.modalidade,
    status: e.status,
    horasCumpridas: e.horas_cumpridas,
    horasMeta: e.horas_meta,
    aluno: { id: e.aluno_id, nome: e.aluno_nome, matricula: e.aluno_matricula },
    professor: { id: e.professor_id, nome: e.professor_nome },
    certificados: certificadosDo(e.id),
    documentos: documentosDo(e.id).map((d) => ({
      tipo: d.tipo_id,
      codigo: d.codigo,
      titulo: d.titulo,
      fase: d.fase,
      status: d.status,
      observacao: d.observacao,
      arquivoAluno: d.arquivo_aluno ? url(d.tipo_id, 'aluno') : null,
      arquivoProfessor: d.arquivo_professor ? url(d.tipo_id, 'professor') : null,
      atualizadoEm: d.atualizado_em,
    })),
  };
}

export function buscarEstagio(id) {
  return paraJson(db.prepare(`${SELECT_ESTAGIO} WHERE e.id = ?`).get(id));
}

export function listarEstagios(usuario) {
  const coluna = usuario.papel === 'professor' ? 'e.professor_id' : 'e.aluno_id';
  return db.prepare(`${SELECT_ESTAGIO} WHERE ${coluna} = ? ORDER BY e.id`).all(usuario.id).map(paraJson);
}

// Carrega o estágio garantindo que o usuário é o aluno ou o professor dele
export function estagioDoUsuario(id, usuario) {
  const e = db.prepare('SELECT * FROM estagios WHERE id = ?').get(Number(id) || 0);
  if (!e) throw new ErroApi(404, 'Estágio não encontrado.');
  if (e.aluno_id !== usuario.id && e.professor_id !== usuario.id) {
    throw new ErroApi(403, 'Você não tem acesso a este estágio.');
  }
  return e;
}

export function certificadoDoEstagio(estagioId, id) {
  const c = db.prepare('SELECT * FROM certificados WHERE estagio_id = ? AND id = ?').get(estagioId, Number(id) || 0);
  if (!c) throw new ErroApi(404, 'Certificado não encontrado.');
  return c;
}

export function documentoDoEstagio(estagioId, tipo) {
  const d = db.prepare(`
    SELECT d.*, t.codigo, t.titulo
      FROM documentos d
      JOIN tipos_documento t ON t.id = d.tipo_id
     WHERE d.estagio_id = ? AND d.tipo_id = ?`).get(estagioId, tipo);
  if (!d) throw new ErroApi(404, 'Documento não encontrado.');
  return d;
}
