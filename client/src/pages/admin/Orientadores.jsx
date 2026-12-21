import { useState } from 'react';
import Modal from '../../components/Modal';
import { botaoPerigo, botaoPrimario, botaoSecundario, card } from '../../components/estilos';
import { useAvisos } from '../../contexts/AvisosContext';
import { useNotificacoes } from '../../contexts/NotificacoesContext';
import { useDados } from '../../hooks/useDados';
import { api } from '../../services/api';
import { formatarData } from '../../utils/datas';
import ModalCriarConta from './ModalCriarConta';

const ABAS = [
  { situacao: 'pendente', rotulo: 'Pendentes', vazio: 'Nenhum cadastro aguardando aprovação.' },
  { situacao: 'ativo', rotulo: 'Aprovados', vazio: 'Nenhum orientador aprovado.' },
  { situacao: 'recusado', rotulo: 'Recusados', vazio: 'Nenhum cadastro recusado.' },
  { situacao: 'coordenadores', rotulo: 'Coordenadores', vazio: 'Nenhum coordenador cadastrado.' },
];

const buscarTodos = async () => {
  const listas = await Promise.all(ABAS.map((a) => (a.situacao === 'coordenadores' ? api.admin.coordenadores() : api.admin.orientadores(a.situacao))));
  return Object.fromEntries(ABAS.map((a, i) => [a.situacao, listas[i]]));
};

export default function Orientadores() {
  const avisar = useAvisos();
  const { versao } = useNotificacoes();
  const [recarga, setRecarga] = useState(0);
  const { dados, erro } = useDados(buscarTodos, [versao, recarga]);
  const [aba, setAba] = useState('pendente');
  const [recusando, setRecusando] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [criando, setCriando] = useState(false);

  function contaCriada(conta) {
    setCriando(false);
    setAba(conta.papel === 'admin' ? 'coordenadores' : 'ativo');
    setRecarga((n) => n + 1);
  }

  async function decidir(orientador, acao, mensagem) {
    setEnviando(true);
    try {
      await acao(orientador.id);
      avisar({ texto: mensagem });
    } catch (e) {
      avisar({ tom: 'erro', texto: e.message });
    } finally {
      setEnviando(false);
      setRecusando(null);
      setRecarga((n) => n + 1);
    }
  }

  const atual = ABAS.find((a) => a.situacao === aba);
  const lista = dados?.[aba];

  return (
    <div className="space-y-6">
      <section className={`${card} flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center`}>
        <div>
          <h1 className="text-xl font-bold">Coordenação</h1>
          <p className="mt-1 text-xs text-gray-500">Aprove os cadastros de professores ou crie contas de professor e de coordenador.</p>
        </div>
        <button onClick={() => setCriando(true)} className={`${botaoPrimario} self-start whitespace-nowrap sm:self-auto`}>+ Criar conta</button>
      </section>

      <section className={`${card} overflow-hidden`}>
        <div className="flex gap-1 border-b border-gray-200 bg-gray-50 px-4 pt-3" role="tablist">
          {ABAS.map((a) => (
            <button
              key={a.situacao}
              role="tab"
              aria-selected={a.situacao === aba}
              onClick={() => setAba(a.situacao)}
              className={`-mb-px flex items-center gap-2 rounded-t-md border px-4 py-2 text-xs font-semibold ${a.situacao === aba ? 'border-gray-200 border-b-white bg-white text-emerald-800' : 'border-transparent text-gray-500 hover:text-gray-800'}`}
            >
              {a.rotulo}
              {dados && <span className="rounded-full bg-gray-100 px-1.5 py-0.5 text-[10px] text-gray-600">{dados[a.situacao].length}</span>}
            </button>
          ))}
        </div>

        {!lista?.length ? (
          <p className="px-6 py-12 text-center text-sm text-gray-500">{erro ? erro.message : lista ? atual.vazio : 'Carregando...'}</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {lista.map((o) => (
              <li key={o.id} data-orientador={o.matricula} className="flex flex-col gap-4 px-6 py-4 sm:flex-row sm:items-center">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-800">
                  {o.nome.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{o.nome}</p>
                  <p className="mt-0.5 text-xs text-gray-500">{aba === 'coordenadores' ? 'Mat.' : 'SIAPE'} {o.matricula} • {o.email} • cadastro: {formatarData(o.criadoEm)}</p>
                </div>
                {aba === 'pendente' && (
                  <div className="flex gap-2">
                    <button disabled={enviando} onClick={() => setRecusando(o)} className={botaoSecundario}>Recusar</button>
                    <button disabled={enviando} onClick={() => decidir(o, api.admin.aprovar, `Cadastro de ${o.nome} aprovado.`)} className={botaoPrimario}>Aprovar</button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {criando && <ModalCriarConta aoFechar={() => setCriando(false)} aoCriar={contaCriada} />}

      {recusando && (
        <Modal titulo="Recusar cadastro" aoFechar={() => setRecusando(null)}>
          <p className="text-sm text-gray-600">
            <strong>{recusando.nome}</strong> não vai conseguir entrar no sistema. Deseja recusar este cadastro?
          </p>
          <div className="mt-6 flex justify-end gap-2">
            <button onClick={() => setRecusando(null)} className={botaoSecundario}>Cancelar</button>
            <button disabled={enviando} onClick={() => decidir(recusando, api.admin.recusar, 'Cadastro recusado.')} className={botaoPerigo}>Recusar cadastro</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
