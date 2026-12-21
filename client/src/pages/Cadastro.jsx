import { useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router';
import TelaAcesso from '../components/TelaAcesso';
import { botaoPrimario, campo } from '../components/estilos';
import { inicioPorPapel } from '../components/rotas';
import { useSessao } from '../contexts/SessaoContext';
import { api } from '../services/api';

const TIPOS = {
  professor: {
    nome: 'Orientador',
    descricao: 'Professor da FACSI',
    titulo: 'Solicitar cadastro',
    subtitulo: 'Envie seus dados institucionais para a coordenação avaliar.',
    painel: {
      titulo: 'Oriente e acompanhe seus estagiários',
      texto: 'O cadastro de professor passa pela coordenação antes de liberar o acesso.',
      itens: [
        { titulo: 'Envie a solicitação', texto: 'Nome, matrícula SIAPE e e-mail institucional.' },
        { titulo: 'Aguarde a coordenação', texto: 'Ela confere os seus dados e aprova o cadastro.' },
        { titulo: 'Comece a orientar', texto: 'Aceite pedidos, assine documentos e aprove certificados.' },
      ],
    },
    rotuloMatricula: 'Matrícula SIAPE',
    exemplo: 'Ex: PROF02',
    info: 'Seu cadastro passa pela aprovação da coordenação antes de liberar o acesso.',
    icone: <><path d="M22 10 12 5 2 10l10 5 10-5Z" /><path d="M6 12v5c3 3 9 3 12 0v-5" /></>,
  },
  aluno: {
    nome: 'Orientando',
    descricao: 'Discente em estágio',
    titulo: 'Criar conta',
    subtitulo: 'Preencha seus dados institucionais. Leva menos de um minuto.',
    painel: {
      titulo: 'Comece o seu estágio em três passos',
      texto: 'A conta de discente é liberada na hora, sem esperar aprovação.',
      itens: [
        { titulo: 'Crie a sua conta', texto: 'Nome, matrícula e e-mail institucional.' },
        { titulo: 'Escolha um orientador', texto: 'Peça orientação a um professor da FACSI.' },
        { titulo: 'Envie documentos e horas', texto: 'Os anexos do estágio e os certificados de carga horária.' },
      ],
    },
    rotuloMatricula: 'Matrícula do discente',
    exemplo: 'Ex: 2023015',
    info: 'Depois de criar a conta você já entra com a sua matrícula e pode pedir orientação a um professor.',
    icone: <><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 4-6 8-6s8 2 8 6" /></>,
  },
};

const vazio = { nome: '', matricula: '', email: '' };

export default function Cadastro() {
  const { usuario, entrar } = useSessao();
  const [params] = useSearchParams();
  const [papel, setPapel] = useState(params.get('tipo') === 'orientando' ? 'aluno' : 'professor');
  const [valores, setValores] = useState(vazio);
  const [erro, setErro] = useState(null); // { campo, mensagem }
  const [enviando, setEnviando] = useState(false);
  const [aguardandoAprovacao, setAguardandoAprovacao] = useState(false);

  if (usuario) return <Navigate to={inicioPorPapel[usuario.papel]} replace />;

  if (aguardandoAprovacao) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-10 text-center shadow-xl shadow-gray-900/5">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-xl">⏳</div>
          <h1 className="mt-4 text-xl font-bold">Cadastro enviado</h1>
          <p className="mt-2 text-sm text-gray-500">A coordenação precisa aprovar o seu cadastro de orientador. Depois disso, é só entrar com a sua matrícula.</p>
          <Link to="/login" className={`${botaoPrimario} mt-6 inline-block`}>Voltar para o login</Link>
        </div>
      </div>
    );
  }

  const tipo = TIPOS[papel];

  async function cadastrar(e) {
    e.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      const criado = await api.usuarios.cadastrar({ ...valores, papel });
      if (criado.situacao === 'pendente') setAguardandoAprovacao(true);
      else await entrar(criado.matricula);
    } catch (e) {
      setErro({ campo: e.campo, mensagem: e.message });
      setEnviando(false);
    }
  }

  const campoDe = (chave, rotulo, props) => (
    <div>
      <label htmlFor={chave} className="mb-1.5 block text-xs font-semibold text-gray-700">{rotulo}</label>
      <input
        id={chave}
        required
        value={valores[chave]}
        onChange={(e) => {
          setValores({ ...valores, [chave]: e.target.value });
          if (erro?.campo === chave) setErro(null);
        }}
        aria-invalid={erro?.campo === chave}
        className={`${campo(erro?.campo === chave)} !rounded-lg`}
        {...props}
      />
      {erro?.campo === chave && <p role="alert" className="mt-1.5 text-xs text-rose-600">{erro.mensagem}</p>}
    </div>
  );

  const camposConhecidos = Object.keys(vazio);

  return (
    <TelaAcesso {...tipo.painel} numerado>
      <Link to="/login" className="text-xs font-semibold text-emerald-700 hover:underline">← Voltar para o login</Link>
      <h1 className="mt-4 text-2xl font-bold tracking-tight">{tipo.titulo}</h1>
      <p className="mt-1.5 text-sm text-gray-500">{tipo.subtitulo}</p>

      <div className="mt-6 grid grid-cols-2 gap-1 rounded-xl bg-gray-100 p-1" role="radiogroup" aria-label="Tipo de cadastro">
        {Object.entries(TIPOS).map(([chave, t]) => {
          const ativo = chave === papel;
          return (
            <button
              key={chave}
              type="button"
              role="radio"
              aria-checked={ativo}
              onClick={() => { setPapel(chave); setErro(null); }}
              className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition ${ativo ? 'bg-white text-emerald-800 shadow-sm' : 'text-gray-500 hover:text-gray-800'}`}
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">{t.icone}</svg>
              {t.nome}
            </button>
          );
        })}
      </div>

      <form className="mt-6 space-y-4" onSubmit={cadastrar}>
        {campoDe('nome', 'Nome completo', { placeholder: 'Ex: Ana Beatriz Moura', autoComplete: 'name', maxLength: 100 })}
        {campoDe('matricula', tipo.rotuloMatricula, { placeholder: tipo.exemplo, autoComplete: 'off', maxLength: 20 })}
        {campoDe('email', 'E-mail institucional', { type: 'email', placeholder: 'nome.sobrenome@unifesspa.edu.br', autoComplete: 'email' })}

        <p className="rounded-lg border border-emerald-100 bg-emerald-50 p-3 text-xs leading-relaxed text-emerald-900">{tipo.info}</p>

        {erro && !camposConhecidos.includes(erro.campo) && (
          <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">{erro.mensagem}</p>
        )}

        <button disabled={enviando} className={`${botaoPrimario} h-12 w-full !rounded-lg !text-sm`}>
          {enviando ? 'Cadastrando...' : `Cadastrar ${tipo.nome.toLowerCase()}`}
        </button>
      </form>
    </TelaAcesso>
  );
}
