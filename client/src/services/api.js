// Único lugar do front que fala com o backend.
// PROVISÓRIO: manda a matrícula no cabeçalho X-Matricula. Quando o passo 4 (cookie) for feito,
// é só remover o cabeçalho daqui.

const CHAVE_MATRICULA = 'facsi_matricula';

export const matriculaSalva = {
  ler: () => localStorage.getItem(CHAVE_MATRICULA),
  salvar: (matricula) => localStorage.setItem(CHAVE_MATRICULA, matricula),
  limpar: () => localStorage.removeItem(CHAVE_MATRICULA),
};

export class ErroApi extends Error {
  constructor(status, mensagem, campo) {
    super(mensagem);
    this.status = status;
    this.campo = campo;
  }
}

async function requisitar(caminho, { metodo = 'GET', corpo } = {}) {
  const headers = {};
  const matricula = matriculaSalva.ler();
  if (matricula) headers['X-Matricula'] = matricula;

  let body = corpo;
  if (corpo !== undefined && !(corpo instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(corpo);
  }

  let res;
  try {
    res = await fetch(`/api${caminho}`, { method: metodo, headers, body });
  } catch {
    throw new ErroApi(0, 'Não foi possível conectar ao servidor.');
  }
  return res;
}

async function json(caminho, opcoes) {
  const res = await requisitar(caminho, opcoes);
  if (res.ok && (res.status === 204 || res.headers.get('Content-Length') === '0')) return null;
  const dados = await res.json().catch(() => null);
  if (!res.ok) throw new ErroApi(res.status, dados?.erro ?? 'Erro inesperado no servidor.', dados?.campo);
  return dados;
}

function formularioDocumento(arquivo, campos = {}) {
  const form = new FormData();
  for (const [chave, valor] of Object.entries(campos)) form.append(chave, String(valor));
  if (arquivo) form.append('arquivo', arquivo);
  return form;
}

const doc = (id, tipo) => `/estagios/${id}/documentos/${tipo}`;

export const api = {
  auth: {
    login: (matricula) => json('/login', { metodo: 'POST', corpo: { matricula } }),
    eu: () => json('/eu'),
  },
  usuarios: {
    cadastrar: (dados) => json('/usuarios', { metodo: 'POST', corpo: dados }),
  },
  admin: {
    orientadores: (situacao = 'pendente') => json(`/admin/orientadores?situacao=${situacao}`),
    aprovar: (id) => json(`/admin/orientadores/${id}/aprovar`, { metodo: 'POST' }),
    recusar: (id) => json(`/admin/orientadores/${id}/recusar`, { metodo: 'POST' }),
    coordenadores: () => json('/admin/coordenadores'),
    criarUsuario: (dados) => json('/admin/usuarios', { metodo: 'POST', corpo: dados }),
  },
  solicitacoes: {
    orientadores: () => json('/orientadores'),
    meuPedido: () => json('/solicitacoes'),
    recebidas: () => json('/solicitacoes'),
    criar: (professorId, empresa) => json('/solicitacoes', { metodo: 'POST', corpo: { professorId, empresa } }),
    cancelar: (id) => json(`/solicitacoes/${id}/cancelar`, { metodo: 'POST' }),
    aceitar: (id) => json(`/solicitacoes/${id}/aceitar`, { metodo: 'POST' }),
    recusar: (id, motivo) => json(`/solicitacoes/${id}/recusar`, { metodo: 'POST', corpo: { motivo } }),
  },
  estagios: {
    listar: () => json('/estagios'),
    buscar: (id) => json(`/estagios/${id}`),
    vincular: (alunoMatricula, empresa) => json('/estagios', { metodo: 'POST', corpo: { alunoMatricula, empresa } }),
    aceitar: (id) => json(`/estagios/${id}/aceitar`, { metodo: 'POST' }),
  },
  certificados: {
    enviar: (id, arquivo, dados) =>
      json(`/estagios/${id}/certificados`, { metodo: 'POST', corpo: formularioDocumento(arquivo, dados) }),
    aprovar: (id, certificado) => json(`/estagios/${id}/certificados/${certificado}/aprovar`, { metodo: 'POST' }),
    recusar: (id, certificado, motivo) => json(`/estagios/${id}/certificados/${certificado}/recusar`, { metodo: 'POST', corpo: { motivo } }),
  },
  documentos: {
    enviar: (id, tipo, arquivo, empresaAssinou) =>
      json(`${doc(id, tipo)}/enviar`, { metodo: 'POST', corpo: formularioDocumento(arquivo, { empresaAssinou }) }),
    aprovar: (id, tipo, arquivo) =>
      json(`${doc(id, tipo)}/aprovar`, { metodo: 'POST', corpo: formularioDocumento(arquivo) }),
    devolver: (id, tipo, motivo) => json(`${doc(id, tipo)}/devolver`, { metodo: 'POST', corpo: { motivo } }),
    // Devolve { blob, nome }. É via fetch porque um <a href> não enviaria o X-Matricula.
    baixar: async (url) => {
      const res = await requisitar(url.replace(/^\/api/, ''));
      if (!res.ok) throw new ErroApi(res.status, 'Não foi possível abrir o arquivo.');
      const nome = res.headers.get('Content-Disposition')?.match(/filename="([^"]+)"/)?.[1] ?? 'documento';
      return { blob: await res.blob(), nome };
    },
  },
  formularios: {
    buscar: (id, tipo) => json(`/estagios/${id}/formularios/${tipo}`),
    salvar: (id, tipo, corpo) => json(`/estagios/${id}/formularios/${tipo}`, { metodo: 'PUT', corpo }),
    // Salva os dados e devolve o .docx preenchido: { blob, nome }
    gerar: async (id, tipo, corpo) => {
      const res = await requisitar(`/estagios/${id}/formularios/${tipo}/gerar`, { metodo: 'POST', corpo });
      if (!res.ok) {
        const dados = await res.json().catch(() => null);
        throw new ErroApi(res.status, dados?.erro ?? 'Não foi possível gerar o documento.', dados?.campo);
      }
      const nome = res.headers.get('Content-Disposition')?.match(/filename="([^"]+)"/)?.[1] ?? 'documento.docx';
      return { blob: await res.blob(), nome };
    },
  },
  perfil: {
    buscar: () => json('/perfil'),
    salvar: (valores) => json('/perfil', { metodo: 'PUT', corpo: { valores } }),
  },
  notificacoes: {
    listar: () => json('/notificacoes'),
    marcarLida: (id) => json(`/notificacoes/${id}/lida`, { metodo: 'POST' }),
    marcarTodas: () => json('/notificacoes/lidas', { metodo: 'POST' }),
  },
};
