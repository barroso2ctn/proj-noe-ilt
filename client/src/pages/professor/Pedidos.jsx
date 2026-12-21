import { useState } from 'react';
import Modal from '../../components/Modal';
import { botaoPerigo, botaoPrimario, botaoSecundario, card } from '../../components/estilos';
import { useAvisos } from '../../contexts/AvisosContext';
import { api } from '../../services/api';
import { formatarData } from '../../utils/datas';

function ModalRecusar({ pedido, aoFechar, aoConfirmar, enviando }) {
  const [motivo, setMotivo] = useState('');

  return (
    <Modal titulo={`Recusar o pedido de ${pedido.aluno.nome}`} aoFechar={aoFechar}>
      <form onSubmit={(e) => { e.preventDefault(); aoConfirmar(motivo); }}>
        <label className="block text-xs font-semibold text-gray-700">
          Por que o pedido está sendo recusado?
          <textarea
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            autoFocus
            maxLength={500}
            rows={4}
            placeholder="Ex: já estou sem vagas de orientação neste semestre"
            className="mt-1.5 w-full rounded-md border border-gray-300 p-3 text-sm font-normal outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20"
          />
        </label>
        <p className="mt-1 text-right text-[11px] text-gray-400">{motivo.length}/500</p>
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" onClick={aoFechar} className={botaoSecundario}>Cancelar</button>
          <button disabled={!motivo.trim() || enviando} className={botaoPerigo}>Recusar pedido</button>
        </div>
      </form>
    </Modal>
  );
}

// Pedidos de orientação em aberto. Some da tela quando não há nenhum.
export default function Pedidos({ pedidos, aoResponder }) {
  const avisar = useAvisos();
  const [recusando, setRecusando] = useState(null);
  const [enviando, setEnviando] = useState(false);

  async function executar(acao, mensagem) {
    setEnviando(true);
    try {
      await acao();
      avisar({ texto: mensagem });
    } catch (e) {
      avisar({ tom: 'erro', texto: e.message });
    } finally {
      setEnviando(false);
      setRecusando(null);
      aoResponder();
    }
  }

  if (!pedidos?.length) return null;

  return (
    <section className={`${card} overflow-hidden !border-amber-300`}>
      <h2 className="border-b border-amber-200 bg-amber-50 px-6 py-3 text-sm font-bold text-amber-900">
        Pedidos de orientação <span className="font-normal">({pedidos.length})</span>
      </h2>
      <ul className="divide-y divide-gray-100">
        {pedidos.map((p) => (
          <li key={p.id} data-pedido={p.aluno.matricula} className="flex flex-col gap-4 px-6 py-4 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">{p.aluno.nome}</p>
              <p className="mt-0.5 text-xs text-gray-500">
                Mat. {p.aluno.matricula} • {p.aluno.email} • Concedente: <strong className="text-gray-700">{p.empresa}</strong> • {formatarData(p.criadaEm)}
              </p>
            </div>
            <div className="flex gap-2">
              <button disabled={enviando} onClick={() => setRecusando(p)} className={botaoSecundario}>Recusar</button>
              <button disabled={enviando} onClick={() => executar(() => api.solicitacoes.aceitar(p.id), `${p.aluno.nome} agora é seu orientando.`)} className={botaoPrimario}>Aceitar</button>
            </div>
          </li>
        ))}
      </ul>

      {recusando && (
        <ModalRecusar
          pedido={recusando}
          enviando={enviando}
          aoFechar={() => setRecusando(null)}
          aoConfirmar={(motivo) => executar(() => api.solicitacoes.recusar(recusando.id, motivo), 'Pedido recusado.')}
        />
      )}
    </section>
  );
}
