import { db, transacao } from '../db/index.js';
import { ErroApi } from '../erros.js';
import { preencherDocx } from './docx.js';

// Formulários que preenchem os anexos. Cada documento junta dados de três donos:
//   aluno      -> perfil do aluno (telefone, endereço...), dados do estágio e o conteúdo do documento
//   empresa    -> concedente e supervisor (só se o aluno tiver esses dados; é opcional)
//   professor  -> nome e e-mail do cadastro, telefone e portaria do perfil dele ("Meus dados")
// As chaves dos campos são "escopo.campo": perfil, estagio, empresa, anexo2, anexo3, anexo4.

const APOLICE_INSTITUCIONAL = '105';
const CURSO_PADRAO = 'Sistemas de Informação';

const texto = (rotulo, extra) => ({ tipo: 'texto', rotulo, max: 200, ...extra });
const area = (rotulo, extra) => ({ tipo: 'area', rotulo, max: 6000, ...extra });
const data = (rotulo) => ({ tipo: 'data', rotulo });
const telefone = (rotulo) => ({ tipo: 'tel', rotulo });

export const CAMPOS = {
  perfil: {
    curso: texto('Curso', { max: 100 }),
    endereco: texto('Endereço', { larga: true }),
    telefone: telefone('Telefone 1'),
    telefone2: telefone('Telefone 2'),
    portaria: texto('Portaria (nº)', { max: 60 }),
    turma: texto('Turma', { max: 40 }),
    turno: texto('Turno', { max: 40 }),
  },
  estagio: {
    horas_semanais: { tipo: 'selecao', rotulo: 'Carga horária semanal', opcoes: [['20', '20 horas (4 h/dia)'], ['30', '30 horas (6 h/dia)'], ['40', '40 horas (8 h/dia)']] },
    data_inicio: data('Data de início'),
    data_fim: data('Data de término'),
    horas_totais: { tipo: 'numero', rotulo: 'Carga horária total prevista (horas)', max: 2000 },
    recesso_inicio: data('Início do recesso (obrigatório se o estágio passar de 1 ano)'),
    recesso_fim: data('Fim do recesso'),
  },
  empresa: {
    nome: texto('Nome da empresa', { larga: true }),
    cnpj: { tipo: 'cnpj', rotulo: 'CNPJ' },
    endereco: texto('Endereço', { larga: true }),
    telefone: telefone('Telefone da empresa'),
    rep_nome: texto('Nome do representante', { larga: true }),
    rep_cargo: texto('Cargo do representante'),
    rep_cpf: { tipo: 'cpf', rotulo: 'CPF do representante' },
    rep_fone1: telefone('Telefone 1 do representante'),
    rep_fone2: telefone('Telefone 2 do representante'),
    sup_nome: texto('Nome do supervisor', { larga: true }),
    sup_profissao: texto('Profissão / cargo'),
    sup_cpf: { tipo: 'cpf', rotulo: 'CPF do supervisor' },
    sup_registro: texto('Registro em conselho profissional (se houver)'),
    sup_email: { tipo: 'email', rotulo: 'E-mail do supervisor' },
    sup_fone1: telefone('Telefone 1 do supervisor'),
    sup_fone2: telefone('Telefone 2 do supervisor'),
    sup_endereco: texto('Endereço de trabalho do supervisor', { larga: true }),
    remunerado: { tipo: 'selecao', rotulo: 'O estágio é remunerado?', opcoes: [['sim', 'Sim, é remunerado'], ['nao', 'Não, não é remunerado']] },
    remuneracao: texto('Valor da remuneração (R$)', { max: 40 }),
    auxilio: texto('Auxílio transporte (R$)', { max: 40 }),
    apolice: texto('Nº da apólice de seguro da empresa', { max: 60, dica: 'Só se o estágio for remunerado. Se não for, vale a apólice da instituição.' }),
  },
  anexo2: {
    area: area('Área de atuação', { dica: 'Em que área profissional o estágio se enquadra.', max: 1500 }),
    justificativa: area('Justificativa', { dica: 'Por que fazer o estágio?' }),
    obj_geral: area('Objetivo geral', { max: 1500 }),
    obj_especificos: area('Objetivos específicos', { dica: 'Um por linha. A numeração (1., 2., 3.) é feita automaticamente.' }),
    atividades: area('Plano de atividades', { dica: 'Descreva sumariamente as atividades previstas.' }),
    adequacao: area('Adequação pedagógica', { dica: 'A relação do estágio com as disciplinas ou atividades curriculares do curso.' }),
    cronograma: {
      tipo: 'lista', rotulo: 'Cronograma de execução', max: 12, item: 'atividade',
      colunas: {
        atividade: { tipo: 'texto', rotulo: 'Atividade', max: 150 },
        m1: { tipo: 'sim', rotulo: 'Mês 1' }, m2: { tipo: 'sim', rotulo: 'Mês 2' },
        m3: { tipo: 'sim', rotulo: 'Mês 3' }, m4: { tipo: 'sim', rotulo: 'Mês 4' },
      },
    },
  },
  anexo3: {
    titulo: texto('Título do projeto', { larga: true }),
    tema: area('1. Tema / objeto', { dica: 'O que vai ser estudado: a área técnica, o local, as pessoas envolvidas e o resultado que se espera.', max: 20000 }),
    justificativa: area('2. Justificativa', { dica: 'Por que estudar esse assunto nessa empresa: interesse, relevância e fundamentos teóricos.', max: 20000 }),
    objetivos: area('3. Objetivos', { dica: 'Só os específicos, começando com verbo de ação (coletar, interpretar, registrar...).', max: 20000 }),
    metodologia: area('4. Metodologia', { dica: 'Como você fez.', max: 20000 }),
    atividades: area('5. Atividades finalizadas', { dica: 'Descrição detalhada das atividades executadas.', max: 20000 }),
    dificuldades: area('6. Dificuldades encontradas', { max: 20000 }),
    conclusao: area('7. Conclusão', { dica: 'O que você obteve com a experiência do estágio.', max: 20000 }),
    referencias: area('8. Referências', { max: 20000 }),
  },
  anexo4: {
    periodo_inicio: data('Período: de'),
    periodo_fim: data('Período: até'),
    registros: {
      tipo: 'lista', rotulo: 'Registro de frequência', max: 80, item: 'dia',
      colunas: {
        data: { tipo: 'data', rotulo: 'Data' },
        inicio: { tipo: 'hora', rotulo: 'Entrada' },
        fim: { tipo: 'hora', rotulo: 'Saída' },
        descricao: { tipo: 'texto', rotulo: 'Descrição das atividades', max: 300 },
      },
    },
  },
};

// Campos do perfil de cada papel (a página "Meus dados")
export const CAMPOS_PERFIL = {
  aluno: ['curso', 'endereco', 'telefone', 'telefone2'],
  professor: ['telefone', 'telefone2', 'portaria', 'turma', 'turno'],
};

// Como o perfil aparece na tela: blocos de campos, e o rótulo/dica certos para o papel
const BLOCOS_PERFIL = {
  aluno: [['Seus dados', ['curso', 'endereco', 'telefone', 'telefone2']]],
  professor: [
    ['Orientador (Termo de Compromisso e Plano de Atividades)', ['telefone', 'telefone2', 'portaria']],
    ['Turma da disciplina de Estágio (cabeçalho da Ficha de Horas)', ['turma', 'turno']],
  ],
};
const AJUSTES_PERFIL = {
  professor: {
    telefone: { rotulo: 'Telefone 1', dica: 'Sai no Termo e no Plano.' },
    telefone2: { rotulo: 'Telefone 2 (opcional)', dica: 'No Termo, se ficar vazio, saem os telefones da instituição.', opcional: true },
    portaria: { dica: 'Sai no Termo de Compromisso.' },
    turma: { rotulo: 'Turma da disciplina', dica: 'Código da turma de Estágio Supervisionado que você leciona (ex.: 2026.1 ou T01). Sai no cabeçalho da Ficha de Horas, ao lado do seu nome.' },
    turno: { rotulo: 'Turno da disciplina', dica: 'Turno em que a turma funciona (ex.: Manhã, Tarde ou Noite). Não tem relação com o supervisor da empresa.' },
  },
};

// O que cada documento usa do perfil do professor (para avisar o aluno do que vai em branco)
const PERFIL_PROFESSOR_USADO = {
  anexo1: ['portaria'],
  anexo2: ['telefone'],
  anexo3: [],
  anexo4: ['turma', 'turno'],
};

const SEUS_DADOS = ['perfil.curso', 'perfil.endereco', 'perfil.telefone', 'perfil.telefone2'];
const PERIODO = ['estagio.horas_semanais', 'estagio.data_inicio', 'estagio.data_fim', 'estagio.horas_totais'];

// aluno: o que o aluno preenche; empresa: o formulário opcional. Cada item é [título do bloco, campos].
export const FORMULARIOS = {
  anexo1: {
    titulo: 'Termo de Compromisso',
    arquivo: 'Anexo-I-Termo-de-Compromisso',
    aluno: [
      ['Seus dados', SEUS_DADOS],
      ['Duração do estágio', [...PERIODO, 'estagio.recesso_inicio', 'estagio.recesso_fim']],
    ],
    empresa: [
      ['Concedente (empresa)', ['empresa.nome', 'empresa.cnpj', 'empresa.endereco', 'empresa.telefone']],
      ['Representante da empresa', ['empresa.rep_nome', 'empresa.rep_cargo', 'empresa.rep_cpf', 'empresa.rep_fone1', 'empresa.rep_fone2']],
      ['Supervisor indicado pela empresa', ['empresa.sup_nome', 'empresa.sup_profissao', 'empresa.sup_cpf', 'empresa.sup_registro', 'empresa.sup_email', 'empresa.sup_fone1', 'empresa.sup_fone2', 'empresa.sup_endereco']],
      ['Remuneração e seguro', ['empresa.remunerado', 'empresa.remuneracao', 'empresa.auxilio', 'empresa.apolice']],
    ],
  },
  anexo2: {
    titulo: 'Plano de Atividades',
    arquivo: 'Anexo-II-Plano-de-Atividades',
    aluno: [
      ['Seus dados', ['perfil.telefone']],
      ['Período e carga horária', PERIODO],
      ['Conteúdo do plano', ['anexo2.area', 'anexo2.justificativa', 'anexo2.obj_geral', 'anexo2.obj_especificos', 'anexo2.atividades', 'anexo2.adequacao']],
      ['Cronograma', ['anexo2.cronograma']],
    ],
    empresa: [
      ['Empresa ou instituição', ['empresa.nome', 'empresa.endereco', 'empresa.telefone']],
      ['Supervisor', ['empresa.sup_nome', 'empresa.sup_profissao', 'empresa.sup_email', 'empresa.sup_fone1']],
    ],
  },
  anexo3: {
    titulo: 'Relatório Final',
    arquivo: 'Anexo-III-Relatorio-Final',
    aluno: [
      ['Capa', ['anexo3.titulo']],
      ['Relatório', ['anexo3.tema', 'anexo3.justificativa', 'anexo3.objetivos', 'anexo3.metodologia', 'anexo3.atividades', 'anexo3.dificuldades', 'anexo3.conclusao', 'anexo3.referencias']],
    ],
    empresa: null,
  },
  anexo4: {
    titulo: 'Ficha de Horas',
    arquivo: 'Anexo-IV-Ficha-de-Horas',
    // O supervisor assina cada linha da ficha, então o nome dele é pedido direto, sem a pergunta
    // "tem os dados da empresa?". É o mesmo dado do Termo e do Plano: se já foi informado lá, vem pronto.
    aluno: [
      ['Local de estágio e supervisor responsável', ['empresa.nome', 'empresa.sup_nome']],
      ['Período da ficha', ['anexo4.periodo_inicio', 'anexo4.periodo_fim']],
      ['Registro de frequência', ['anexo4.registros']],
    ],
    empresa: null,
  },
};

const campoDe = (chave) => {
  const [escopo, nome] = chave.split('.');
  return CAMPOS[escopo]?.[nome];
};
const chavesDe = (blocos) => (blocos ?? []).flatMap(([, chaves]) => chaves);

export function formularioDoTipo(tipo) {
  if (!Object.hasOwn(FORMULARIOS, tipo)) throw new ErroApi(404, 'Documento não encontrado.');
  return FORMULARIOS[tipo];
}

// ---------- leitura e gravação ----------

function lerJson(sql, ...parametros) {
  const linha = db.prepare(sql).get(...parametros);
  return linha ? JSON.parse(linha.dados) : {};
}

export const lerPerfil = (usuarioId) => lerJson('SELECT dados FROM perfis WHERE usuario_id = ?', usuarioId);
const lerEscopo = (estagioId, escopo) => lerJson('SELECT dados FROM estagio_dados WHERE estagio_id = ? AND escopo = ?', estagioId, escopo);

function gravarPerfil(usuarioId, novos) {
  const dados = { ...lerPerfil(usuarioId), ...novos };
  db.prepare('INSERT INTO perfis (usuario_id, dados) VALUES (?, ?) ON CONFLICT (usuario_id) DO UPDATE SET dados = excluded.dados')
    .run(usuarioId, JSON.stringify(dados));
}

function gravarEscopo(estagioId, escopo, novos) {
  const dados = { ...lerEscopo(estagioId, escopo), ...novos };
  db.prepare('INSERT INTO estagio_dados (estagio_id, escopo, dados) VALUES (?, ?, ?) ON CONFLICT (estagio_id, escopo) DO UPDATE SET dados = excluded.dados')
    .run(estagioId, escopo, JSON.stringify(dados));
}

// ---------- validação ----------

const DIGITOS = (v) => String(v).replace(/\D/g, '');
const dataValida = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v);

function fmtCpf(d) { return d.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4'); }
function fmtCnpj(d) { return d.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5'); }

// Devolve o valor limpo ou lança ErroApi(400) apontando o campo
function normalizar(spec, valor, chave) {
  const erro = (mensagem) => new ErroApi(400, `${spec.rotulo}: ${mensagem}`, chave);
  if (spec.tipo === 'lista') return normalizarLista(spec, valor, chave);
  if (spec.tipo === 'sim') return valor === true || valor === 'true';

  const v = String(valor ?? '').replace(/\r\n?/g, '\n').trim();
  if (!v) return '';
  if (v.length > (spec.max ?? 200)) throw erro(`no máximo ${spec.max ?? 200} caracteres.`);

  switch (spec.tipo) {
    case 'email':
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) throw erro('e-mail inválido.');
      return v.toLowerCase();
    case 'tel':
    case 'hora':
      if (spec.tipo === 'tel' && !/^[0-9 ()+.-]{8,20}$/.test(v)) throw erro('informe só números, com DDD.');
      if (spec.tipo === 'hora' && !/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) throw erro('hora inválida.');
      return v;
    case 'data':
      if (!dataValida(v)) throw erro('data inválida.');
      return v;
    case 'numero':
      if (!/^\d{1,4}$/.test(v) || Number(v) < 1) throw erro('informe um número inteiro maior que zero.');
      return String(Number(v));
    case 'selecao':
      if (!spec.opcoes.some(([valorOpcao]) => valorOpcao === v)) throw erro('escolha uma das opções.');
      return v;
    case 'cpf':
      if (DIGITOS(v).length !== 11) throw erro('o CPF tem 11 números.');
      return fmtCpf(DIGITOS(v));
    case 'cnpj':
      if (DIGITOS(v).length !== 14) throw erro('o CNPJ tem 14 números.');
      return fmtCnpj(DIGITOS(v));
    default:
      return v;
  }
}

function normalizarLista(spec, valor, chave) {
  if (valor === undefined || valor === null || valor === '') return [];
  if (!Array.isArray(valor)) throw new ErroApi(400, `${spec.rotulo}: formato inválido.`, chave);
  if (valor.length > spec.max) throw new ErroApi(400, `${spec.rotulo}: no máximo ${spec.max} linhas.`, chave);

  const itens = valor.map((linha, n) => {
    const limpo = {};
    for (const [nome, coluna] of Object.entries(spec.colunas)) {
      limpo[nome] = normalizar({ ...coluna, rotulo: `${spec.rotulo}, linha ${n + 1} (${coluna.rotulo})` }, linha?.[nome], chave);
    }
    if (limpo.inicio && limpo.fim && limpo.fim <= limpo.inicio) {
      throw new ErroApi(400, `${spec.rotulo}, linha ${n + 1}: a saída deve ser depois da entrada.`, chave);
    }
    return limpo;
  });
  // linhas totalmente em branco não valem
  return itens.filter((i) => Object.values(i).some((v) => v === true || (v !== false && v !== '')));
}

function validarPeriodos(valores) {
  const pares = [
    ['estagio.data_inicio', 'estagio.data_fim', 'A data de término deve ser depois da data de início.'],
    ['estagio.recesso_inicio', 'estagio.recesso_fim', 'O fim do recesso deve ser depois do início.'],
    ['anexo4.periodo_inicio', 'anexo4.periodo_fim', 'O fim do período deve ser depois do início.'],
  ];
  for (const [inicio, fim, mensagem] of pares) {
    if (valores[inicio] && valores[fim] && valores[fim] < valores[inicio]) throw new ErroApi(400, mensagem, fim);
  }
}

// ---------- API do formulário ----------

const temConteudo = (dados) => Object.values(dados).some((v) => v !== '' && v !== false && v !== undefined && !(Array.isArray(v) && !v.length));

function lerTodos(estagio, tipo) {
  return {
    perfil: lerPerfil(estagio.aluno_id),
    estagio: lerEscopo(estagio.id, 'estagio'),
    empresa: lerEscopo(estagio.id, 'empresa'),
    [tipo]: lerEscopo(estagio.id, tipo),
  };
}

// Valores iniciais: o que já foi salvo e, onde está vazio, um palpite razoável
function valoresIniciais(estagio, tipo) {
  const salvos = lerTodos(estagio, tipo);
  const padrao = {
    'perfil.curso': CURSO_PADRAO,
    'estagio.horas_totais': String(estagio.horas_meta),
    'empresa.nome': estagio.empresa,
    'anexo4.periodo_inicio': salvos.estagio.data_inicio,
    'anexo4.periodo_fim': salvos.estagio.data_fim,
  };
  const valores = {};
  for (const chave of [...chavesDe(FORMULARIOS[tipo].aluno), ...chavesDe(FORMULARIOS[tipo].empresa)]) {
    const [escopo, nome] = chave.split('.');
    const salvo = salvos[escopo]?.[nome];
    valores[chave] = salvo !== undefined && salvo !== '' ? salvo : (padrao[chave] ?? (campoDe(chave).tipo === 'lista' ? [] : ''));
  }
  return valores;
}

const blocosParaCliente = (blocos) => blocos?.map(([titulo, chaves]) => ({
  titulo,
  campos: chaves.map((chave) => ({ chave, ...campoDe(chave) })),
})) ?? null;

export function descreverFormulario(estagio, tipo) {
  const f = formularioDoTipo(tipo);
  const aluno = db.prepare('SELECT nome, matricula, email FROM usuarios WHERE id = ?').get(estagio.aluno_id);
  const prof = db.prepare('SELECT nome, email FROM usuarios WHERE id = ?').get(estagio.professor_id);
  const perfilProf = lerPerfil(estagio.professor_id);

  return {
    tipo,
    titulo: f.titulo,
    aluno,
    professor: {
      ...prof,
      telefone: perfilProf.telefone ?? '',
      portaria: perfilProf.portaria ?? '',
      // o que este documento usa do professor e ele ainda não cadastrou
      faltam: PERFIL_PROFESSOR_USADO[tipo].filter((nome) => !perfilProf[nome]).map((nome) => CAMPOS.perfil[nome].rotulo.toLowerCase()),
    },
    passos: { aluno: blocosParaCliente(f.aluno), empresa: blocosParaCliente(f.empresa) },
    valores: valoresIniciais(estagio, tipo),
    // se a empresa já tem dados salvos além do nome, o formulário dela já abre marcado como "sim"
    empresaPreenchida: temConteudo({ ...lerEscopo(estagio.id, 'empresa'), nome: '' }),
  };
}

// Valida e grava os valores recebidos. Campos da empresa só entram se comEmpresa.
export function salvarValores(estagio, tipo, valores, comEmpresa) {
  const f = formularioDoTipo(tipo);
  if (typeof valores !== 'object' || valores === null || Array.isArray(valores)) throw new ErroApi(400, 'Dados do formulário inválidos.');

  const permitidas = [...chavesDe(f.aluno), ...(comEmpresa ? chavesDe(f.empresa) : [])];
  const limpos = {};
  for (const chave of permitidas) {
    if (Object.hasOwn(valores, chave)) limpos[chave] = normalizar(campoDe(chave), valores[chave], chave);
  }
  validarPeriodos({ ...Object.fromEntries(Object.entries(lerTodos(estagio, tipo)).flatMap(([e, d]) => Object.entries(d).map(([k, v]) => [`${e}.${k}`, v]))), ...limpos });

  const porEscopo = {};
  for (const [chave, valor] of Object.entries(limpos)) {
    const [escopo, nome] = chave.split('.');
    (porEscopo[escopo] ??= {})[nome] = valor;
  }
  transacao(() => {
    for (const [escopo, dados] of Object.entries(porEscopo)) {
      if (escopo === 'perfil') gravarPerfil(estagio.aluno_id, dados);
      else gravarEscopo(estagio.id, escopo, dados);
    }
  });
}

// ---------- perfil (página "Meus dados") ----------

export function descreverPerfil(usuario) {
  const nomes = CAMPOS_PERFIL[usuario.papel];
  if (!nomes) throw new ErroApi(403, 'Você não tem permissão para esta ação.');
  const salvo = lerPerfil(usuario.id);
  const campo = (nome) => ({ chave: `perfil.${nome}`, ...CAMPOS.perfil[nome], ...AJUSTES_PERFIL[usuario.papel]?.[nome] });
  return {
    nome: usuario.nome,
    email: usuario.email,
    blocos: BLOCOS_PERFIL[usuario.papel].map(([titulo, lista]) => ({ titulo, campos: lista.map(campo) })),
    valores: Object.fromEntries(nomes.map((nome) => [`perfil.${nome}`, salvo[nome] ?? (nome === 'curso' ? CURSO_PADRAO : '')])),
  };
}

export function salvarPerfil(usuario, valores) {
  const nomes = CAMPOS_PERFIL[usuario.papel];
  if (!nomes) throw new ErroApi(403, 'Você não tem permissão para esta ação.');
  if (typeof valores !== 'object' || valores === null) throw new ErroApi(400, 'Dados inválidos.');
  const limpos = {};
  for (const nome of nomes) {
    const chave = `perfil.${nome}`;
    if (Object.hasOwn(valores, chave)) limpos[nome] = normalizar(CAMPOS.perfil[nome], valores[chave], chave);
  }
  gravarPerfil(usuario.id, limpos);
}

// ---------- geração do documento ----------

const dataBr = (iso) => (iso ? iso.split('-').reverse().join('/') : '');
const intervalo = (de, ate) => (de && ate ? `${dataBr(de)} a ${dataBr(ate)}` : '');
const linhas = (t) => String(t ?? '').split('\n').map((l) => l.trim()).filter(Boolean).join('\n');
const minutos = (hora) => { const [h, m] = hora.split(':').map(Number); return h * 60 + m; };

function totalHoras(registros) {
  const total = registros.reduce((soma, r) => soma + (r.inicio && r.fim ? minutos(r.fim) - minutos(r.inicio) : 0), 0);
  if (!total) return '';
  const [h, m] = [Math.floor(total / 60), total % 60];
  return m ? `${h}h${String(m).padStart(2, '0')}min` : `${h}h`;
}

function tagsDoDocumento(tipo, estagio, comEmpresa) {
  const aluno = db.prepare('SELECT nome, matricula, email FROM usuarios WHERE id = ?').get(estagio.aluno_id);
  const prof = db.prepare('SELECT nome, email FROM usuarios WHERE id = ?').get(estagio.professor_id);
  const { perfil, estagio: periodo, ...resto } = lerTodos(estagio, tipo);
  const perfilProf = lerPerfil(estagio.professor_id);
  const empresa = comEmpresa ? resto.empresa : {};
  const doc = resto[tipo];
  const semanais = periodo.horas_semanais ?? '';
  const periodoEstagio = intervalo(periodo.data_inicio, periodo.data_fim);

  const tags = {
    aluno_nome: aluno.nome,
    aluno_nome_maiusculo: aluno.nome.toLocaleUpperCase('pt-BR'),
    aluno_matricula: aluno.matricula,
    aluno_email: aluno.email,
    aluno_curso: perfil.curso ?? CURSO_PADRAO,
    aluno_endereco: perfil.endereco,
    aluno_fone1: perfil.telefone,
    aluno_fone2: perfil.telefone2,

    prof_nome: prof.nome,
    prof_email: prof.email,
    prof_fone: perfilProf.telefone,
    prof_fone1: perfilProf.telefone,
    prof_fone2: perfilProf.telefone2,
    prof_portaria: perfilProf.portaria,

    // o nome da empresa sempre existe (veio do vínculo), mesmo sem o formulário dela
    empresa_nome: empresa.nome || estagio.empresa,
    empresa_endereco: empresa.endereco,
    empresa_telefone: empresa.telefone,
    empresa_cnpj: empresa.cnpj,
    rep_nome: empresa.rep_nome,
    rep_cargo: empresa.rep_cargo,
    rep_cpf: empresa.rep_cpf,
    rep_fone1: empresa.rep_fone1,
    rep_fone2: empresa.rep_fone2,
    sup_nome: empresa.sup_nome,
    sup_profissao: empresa.sup_profissao,
    sup_cargo: empresa.sup_profissao,
    sup_cpf: empresa.sup_cpf,
    sup_registro: empresa.sup_registro,
    sup_email: empresa.sup_email,
    sup_fone1: empresa.sup_fone1,
    sup_fone2: empresa.sup_fone2,
    sup_endereco: empresa.sup_endereco,
    remuneracao: empresa.remunerado === 'sim' ? empresa.remuneracao : '',
    auxilio: empresa.remunerado === 'sim' ? empresa.auxilio : '',
    apolice_empresa: empresa.remunerado === 'sim' ? empresa.apolice : '',
    apolice_instituicao: empresa.remunerado === 'nao' ? APOLICE_INSTITUCIONAL : '',

    data_inicio: dataBr(periodo.data_inicio),
    data_fim: dataBr(periodo.data_fim),
    horas_semanais: semanais,
    horas_totais: periodo.horas_totais,
    recesso: intervalo(periodo.recesso_inicio, periodo.recesso_fim),
    ano: String(new Date().getFullYear()),
  };
  for (const h of ['20', '30', '40']) {
    tags[`x${h}`] = semanais === h ? 'X' : '';
    tags[`p${h}`] = semanais === h ? periodoEstagio : '';
  }

  if (tipo === 'anexo2') {
    const especificos = linhas(doc.obj_especificos).split('\n').filter(Boolean)
      .map((l, n) => `${n + 1}. ${l.replace(/^(\d+\s*[.)-]|[-•*])\s*/, '')}`).join('\n');
    Object.assign(tags, {
      area: linhas(doc.area),
      justificativa: linhas(doc.justificativa),
      obj_geral: linhas(doc.obj_geral),
      obj_especificos: especificos,
      // a instrução em vermelho do modelo some quando há objetivos
      obj_instrucao: doc.obj_geral || especificos ? ' ' : undefined,
      atividades: linhas(doc.atividades),
      adequacao: linhas(doc.adequacao),
      crono: (doc.cronograma ?? []).map((c) => ({ atividade: c.atividade, m1: c.m1 ? 'X' : '', m2: c.m2 ? 'X' : '', m3: c.m3 ? 'X' : '', m4: c.m4 ? 'X' : '' })),
    });
  }

  if (tipo === 'anexo3') {
    for (const chave of ['tema', 'justificativa', 'objetivos', 'metodologia', 'atividades', 'dificuldades', 'conclusao', 'referencias']) {
      tags[chave] = linhas(doc[chave]);
    }
    tags.titulo_maiusculo = (doc.titulo ?? '').toLocaleUpperCase('pt-BR');
  }

  if (tipo === 'anexo4') {
    const registros = [...(doc.registros ?? [])].sort((a, b) => `${a.data}${a.inicio}`.localeCompare(`${b.data}${b.inicio}`));
    Object.assign(tags, {
      turma: perfilProf.turma,
      turno: perfilProf.turno,
      periodo: intervalo(doc.periodo_inicio || periodo.data_inicio, doc.periodo_fim || periodo.data_fim),
      registros: registros.map((r) => ({
        data: dataBr(r.data),
        horario: r.inicio && r.fim ? `${r.inicio} às ${r.fim}` : (r.inicio || r.fim),
        descricao: r.descricao,
      })),
      total_horas: totalHoras(registros),
    });
  }
  return tags;
}

const MINIMO_DE_LINHAS = { crono: 4, registros: 17 };

export function gerarDocumento(estagio, tipo, comEmpresa) {
  const f = formularioDoTipo(tipo);
  return {
    nome: `${f.arquivo}.docx`,
    // sem formulário próprio da empresa, os dados dela que o documento pede estão no formulário do aluno
    conteudo: preencherDocx(tipo, tagsDoDocumento(tipo, estagio, f.empresa ? comEmpresa : true), MINIMO_DE_LINHAS),
  };
}
