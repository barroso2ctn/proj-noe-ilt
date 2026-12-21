import { useState } from 'react';
import { Link, Navigate } from 'react-router';
import TelaAcesso from '../components/TelaAcesso';
import { botaoPrimario, campo } from '../components/estilos';
import { inicioPorPapel } from '../components/rotas';
import { useSessao } from '../contexts/SessaoContext';

const DESTAQUES = [
  { titulo: 'Documentos em um só lugar', texto: 'Os quatro anexos do estágio, do envio até a assinatura do professor.' },
  { titulo: 'Horas com comprovante', texto: 'Certificados aprovados pelo orientador somam na sua carga horária.' },
  { titulo: 'Avisos na hora certa', texto: 'Você é notificado quando algo depende de você.' },
];

export default function Login() {
  const { usuario, carregando, entrar } = useSessao();
  const [matricula, setMatricula] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  if (carregando) return <p className="text-sm text-gray-500">Carregando...</p>;
  if (usuario) return <Navigate to={inicioPorPapel[usuario.papel]} replace />;

  async function acessar(e) {
    e.preventDefault();
    setErro('');
    setEnviando(true);
    try {
      await entrar(matricula.trim());
    } catch (e) {
      setErro(e.message);
      setEnviando(false);
    }
  }

  return (
    <TelaAcesso
      titulo="Seu estágio supervisionado, do início ao fim"
      texto="Acompanhe documentos, carga horária e orientação sem depender de e-mail ou papel."
      itens={DESTAQUES}
    >
      <h1 className="text-2xl font-bold tracking-tight">Entrar no sistema</h1>
      <p className="mt-1.5 text-sm text-gray-500">Informe sua matrícula institucional.</p>

      <form className="mt-8 space-y-4" onSubmit={acessar}>
        <div>
          <label htmlFor="matricula" className="mb-1.5 block text-xs font-semibold text-gray-700">Matrícula institucional</label>
          <input
            id="matricula"
            value={matricula}
            onChange={(e) => { setMatricula(e.target.value); setErro(''); }}
            placeholder="Digite sua matrícula"
            required
            autoFocus
            aria-invalid={Boolean(erro)}
            className={`${campo(Boolean(erro))} !h-12 !rounded-lg`}
          />
          {erro && <p role="alert" className="mt-1.5 text-xs text-rose-600">{erro}</p>}
        </div>
        <button disabled={enviando} className={`${botaoPrimario} h-12 w-full !rounded-lg !text-sm`}>
          {enviando ? 'Entrando...' : 'Acessar painel'}
        </button>
      </form>

      <div className="my-8 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
        <span className="h-px flex-1 bg-gray-200" />
        Primeiro acesso?
        <span className="h-px flex-1 bg-gray-200" />
      </div>

      <div className="space-y-3">
        <Opcao
          para="/cadastro?tipo=orientando"
          titulo="Criar conta de discente"
          texto="Acesso liberado na hora"
          icone={<><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 4-6 8-6s8 2 8 6" /></>}
        />
        <Opcao
          para="/cadastro?tipo=orientador"
          titulo="Solicitar cadastro de orientador"
          texto="Passa pela aprovação da coordenação"
          icone={<><path d="M22 10 12 5 2 10l10 5 10-5Z" /><path d="M6 12v5c3 3 9 3 12 0v-5" /></>}
        />
      </div>
    </TelaAcesso>
  );
}

function Opcao({ para, titulo, texto, icone }) {
  return (
    <Link to={para} className="group flex items-center gap-3 rounded-lg border border-gray-200 p-3 outline-none transition hover:border-emerald-600 hover:bg-emerald-50/50 focus-visible:border-emerald-600 focus-visible:ring-2 focus-visible:ring-emerald-700/20">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 transition group-hover:bg-emerald-700 group-hover:text-white">
        <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">{icone}</svg>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-gray-900">{titulo}</span>
        <span className="mt-0.5 block text-xs text-gray-500">{texto}</span>
      </span>
      <span aria-hidden="true" className="text-gray-300 transition group-hover:translate-x-0.5 group-hover:text-emerald-700">→</span>
    </Link>
  );
}
