// Popula o banco com dados de teste.
//   npm run db:seed   -> só popula se o banco estiver vazio
//   npm run db:reset  -> APAGA tudo e popula de novo
import bcrypt from 'bcryptjs';
import { db, transacao, criarTabelas, caminhoBanco } from './index.js';

const SENHA_TESTE = 'facsi123';
const reset = process.argv.includes('--reset');

const { total } = db.prepare('SELECT count(*) AS total FROM usuarios').get();
if (total > 0 && !reset) {
  console.log(`O banco já tem ${total} usuário(s). Nada foi alterado.`);
  console.log('Para apagar tudo e recomeçar: npm run db:reset');
  process.exit(0);
}

const hash = bcrypt.hashSync(SENHA_TESTE, 10);

transacao(() => {
  if (reset) {
    for (const tabela of ['estagio_dados', 'perfis', 'notificacoes', 'solicitacoes', 'certificados', 'documentos', 'estagios', 'sessoes', 'tipos_documento', 'usuarios']) {
      db.exec(`DROP TABLE IF EXISTS ${tabela}`);
    }
    criarTabelas();
  }

  const insUsuario = db.prepare(
    'INSERT INTO usuarios (nome, matricula, email, senha_hash, papel, situacao) VALUES (?, ?, ?, ?, ?, ?)'
  );
  const usuario = (nome, matricula, email, papel, situacao = 'ativo') =>
    insUsuario.run(nome, matricula, email, hash, papel, situacao).lastInsertRowid;

  // Coordenação
  usuario('Márcio Antônio Teixeira', 'ADMIN01', 'marcio.teixeira@unifesspa.edu.br', 'admin');

  // Professores orientadores (PROF02 aguarda a aprovação da coordenação)
  const ricardo = usuario('Ricardo Augusto Nogueira', 'PROF01', 'ricardo.nogueira@unifesspa.edu.br', 'professor');
  usuario('Carlos Eduardo Lima', 'PROF02', 'carlos.lima@unifesspa.edu.br', 'professor', 'pendente');
  const mariana = usuario('Mariana Costa Albuquerque', 'PROF03', 'mariana.albuquerque@unifesspa.edu.br', 'professor');
  const rafael = usuario('Rafael Barbosa Menezes', 'PROF04', 'rafael.menezes@unifesspa.edu.br', 'professor');

  // Discentes
  const gabriel = usuario('Gabriel Martins Silva', '2021001', 'gabriel.silva@unifesspa.edu.br', 'aluno');
  const camila = usuario('Camila Ferreira Santos', '2021002', 'camila.santos@unifesspa.edu.br', 'aluno');
  usuario('Lucas Andrade Oliveira', '2022003', 'lucas.oliveira@unifesspa.edu.br', 'aluno');
  const beatriz = usuario('Beatriz Almeida Nascimento', '2022004', 'beatriz.nascimento@unifesspa.edu.br', 'aluno');
  const thiago = usuario('Thiago Henrique Pacheco', '2023005', 'thiago.pacheco@unifesspa.edu.br', 'aluno');
  const larissa = usuario('Larissa Monteiro Duarte', '2023006', 'larissa.duarte@unifesspa.edu.br', 'aluno');

  const insEstagio = db.prepare(
    'INSERT INTO estagios (aluno_id, professor_id, empresa, status, horas_cumpridas) VALUES (?, ?, ?, ?, ?)'
  );
  const insDocumento = db.prepare(
    'INSERT INTO documentos (estagio_id, tipo_id, status, observacao) VALUES (?, ?, ?, ?)'
  );
  // statusDocs: { anexo1: 'aprovado', anexo2: ['devolvido', 'motivo'], ... }
  const estagio = (alunoId, professorId, empresa, status, horas, statusDocs) => {
    const id = insEstagio.run(alunoId, professorId, empresa, status, horas).lastInsertRowid;
    for (const [tipo, valor] of Object.entries(statusDocs)) {
      const [statusDoc, observacao = null] = [].concat(valor);
      insDocumento.run(id, tipo, statusDoc, observacao);
    }
    return id;
  };

  const estGabriel = estagio(gabriel, ricardo, 'Secretaria de Tecnologia — Marabá', 'ativo', 85, {
    anexo1: 'aprovado', anexo2: 'aguardando_professor', anexo4: 'pendente', anexo3: 'pendente',
  });
  estagio(camila, ricardo, 'Vale S.A. (Setor de TI)', 'pendente', 0, {
    anexo1: 'pendente', anexo2: 'pendente', anexo4: 'pendente', anexo3: 'pendente',
  });
  const estBeatriz = estagio(beatriz, mariana, 'Hospital Materno Infantil de Marabá (Setor de TI)', 'ativo', 150, {
    anexo1: 'aprovado', anexo2: 'aprovado', anexo4: 'aguardando_professor', anexo3: 'pendente',
  });
  const estThiago = estagio(thiago, mariana, 'Prefeitura Municipal de Marabá (Departamento de TI)', 'ativo', 40, {
    anexo1: ['devolvido', 'Falta a assinatura do representante da empresa na última página.'],
    anexo2: 'pendente', anexo4: 'pendente', anexo3: 'pendente',
  });

  // Larissa ainda não tem vínculo: pediu orientação ao Rafael e aguarda a resposta
  db.prepare('INSERT INTO solicitacoes (aluno_id, professor_id, empresa) VALUES (?, ?, ?)')
    .run(larissa, rafael, 'Banco da Amazônia (Agência Marabá)');

  // Dados que alimentam os formulários dos documentos: perfis de quem já preencheu e dados dos estágios em andamento
  const gravarPerfil = db.prepare('INSERT INTO perfis (usuario_id, dados) VALUES (?, ?)');
  const gravarDados = db.prepare('INSERT INTO estagio_dados (estagio_id, escopo, dados) VALUES (?, ?, ?)');
  const perfil = (id, dados) => gravarPerfil.run(id, JSON.stringify(dados));
  const dados = (id, escopo, valores) => gravarDados.run(id, escopo, JSON.stringify(valores));
  const CURSO = 'Bacharelado em Sistemas de Informação';

  perfil(ricardo, { telefone: '(94) 99201-4410', telefone2: '(94) 3322-1180', portaria: '014/2026', turma: '2026.1 (T01)', turno: 'Noite' });
  perfil(mariana, { telefone: '(94) 99187-3025', portaria: '021/2026', turma: '2026.1 (T02)', turno: 'Manhã' });
  perfil(rafael, { telefone: '(94) 98156-7742', portaria: '027/2026', turma: '2026.1 (T03)', turno: 'Tarde' });
  perfil(gabriel, { curso: CURSO, endereco: 'Rua Pará, 245, Núcleo Nova Marabá, Marabá/PA', telefone: '(94) 99144-2301' });
  perfil(beatriz, { curso: CURSO, endereco: 'Av. Tocantins, 1080, Cidade Nova, Marabá/PA', telefone: '(94) 98233-9087' });

  dados(estGabriel, 'estagio', { horas_semanais: '30', data_inicio: '2026-09-01', data_fim: '2027-02-26', horas_totais: '170' });
  dados(estGabriel, 'empresa', {
    nome: 'Secretaria de Tecnologia — Marabá', cnpj: '04.512.337/0001-60', endereco: 'Av. Antônio Vilhena, 300, Centro, Marabá/PA', telefone: '(94) 3324-5500',
    rep_nome: 'Helena Rodrigues Bastos', rep_cargo: 'Secretária de Tecnologia', rep_cpf: '321.654.987-00', rep_fone1: '(94) 3324-5501',
    sup_nome: 'André Luiz Cavalcante', sup_profissao: 'Analista de Sistemas', sup_email: 'andre.cavalcante@tecnologia.maraba.pa.gov.br', sup_fone1: '(94) 99166-0420',
    remunerado: 'sim', remuneracao: '1.100,00', auxilio: '150,00', apolice: 'AP-2026-0457',
  });
  dados(estBeatriz, 'estagio', { horas_semanais: '30', data_inicio: '2026-06-01', data_fim: '2026-12-18', horas_totais: '170' });
  dados(estBeatriz, 'empresa', {
    nome: 'Hospital Materno Infantil de Marabá', cnpj: '12.744.906/0001-18', endereco: 'Folha 31, Quadra 24, Nova Marabá, Marabá/PA', telefone: '(94) 3312-7000',
    rep_nome: 'Dr. Paulo Sérgio Amaral', rep_cargo: 'Diretor Administrativo', rep_cpf: '147.258.369-00', rep_fone1: '(94) 3312-7001',
    sup_nome: 'Juliana Prado Siqueira', sup_profissao: 'Coordenadora de TI', sup_email: 'juliana.siqueira@hmi.maraba.pa.gov.br', sup_fone1: '(94) 98122-6639',
    remunerado: 'nao',
  });

  const insNotificacao = db.prepare(
    'INSERT INTO notificacoes (usuario_id, tipo, texto, link) VALUES (?, ?, ?, ?)'
  );
  insNotificacao.run(ricardo, 'envio',
    'Gabriel Martins Silva enviou o Anexo II assinado por ele e pela empresa. Liberado para sua assinatura.',
    `/professor/estagios/${estGabriel}#doc-anexo2`);
  insNotificacao.run(camila, 'convite',
    'Ricardo Augusto Nogueira enviou um convite de orientação de estágio (Vale S.A. (Setor de TI)).',
    '/aluno/estagio');
  insNotificacao.run(mariana, 'envio',
    'Beatriz Almeida Nascimento enviou o Anexo IV assinado por ela e pela empresa. Liberado para sua assinatura.',
    `/professor/estagios/${estBeatriz}#doc-anexo4`);
  insNotificacao.run(thiago, 'devolucao',
    'Documento devolvido (Anexo I): "Falta a assinatura do representante da empresa na última página."',
    '/aluno/estagio#doc-anexo1');
  insNotificacao.run(rafael, 'convite',
    'Larissa Monteiro Duarte pediu para ser sua orientanda (Banco da Amazônia (Agência Marabá)).',
    '/professor/orientandos');
});

console.log(`Banco pronto em ${caminhoBanco}\n`);
console.table(db.prepare('SELECT matricula, nome, papel, situacao FROM usuarios ORDER BY id').all());
console.log(`Senha de todas as contas de teste: ${SENHA_TESTE}`);
