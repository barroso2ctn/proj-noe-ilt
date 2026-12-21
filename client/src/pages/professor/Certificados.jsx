import { useState } from 'react';
import CartaoCertificado from '../../components/CartaoCertificado';
import Modal from '../../components/Modal';
import { botaoPerigo, botaoPrimario, botaoSecundario, card } from '../../components/estilos';
import { useAvisos } from '../../contexts/AvisosContext';
import { api } from '../../services/api';

function ModalRecusar({ certificado, aoFechar, aoConfirmar, enviando }) {
  const [motivo, setMotivo] = useState('');

  return (
    <Modal titulo={`Recusar o certificado "${certificado.titulo}"`} aoFechar={aoFechar}>
      <form onSubmit={(e) => { e.preventDefault(); aoConfirmar(motivo); }}>
        <label className="block text-xs font-semibold text-gray-700">
          Por que o certificado está sendo recusado?
          <textarea
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            autoFocus
            maxLength={500}
            rows={4}
            placeholder="Ex: o certificado não informa a carga horária"
            className="mt-1.5 w-full rounded-md border border-gray-300 p-3 text-sm font-normal outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20"
          />
        </label>
        <p className="mt-1 text-right text-[11px] text-gray-400">{motivo.length}/500</p>
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" onClick={aoFechar} className={botaoSecundario}>Cancelar</button>
          <button disabled={!motivo.trim() || enviando} className={botaoPerigo}>Recusar certificado</button>
        </div>
      </form>
    </Modal>
  );
}

function Avaliacao({ estagioId, certificado: c, aoMudar }) {
  const avisar = useAvisos();
  const [recusando, setRecusando] = useState(false);
  const [enviando, setEnviando] = useState(false);

  async function executar(acao, mensagem) {
    setEnviando(true);
    try {
      aoMudar(await acao());
      avisar({ texto: mensagem });
    } catch (e) {
      avisar({ tom: 'erro', texto: e.message });
    } finally {
      setRecusando(false);
      setEnviando(false);
    }
  }

  return (
    <CartaoCertificado certificado={c}>
      {c.status === 'pendente' && (
        <div className="flex gap-2">
          <button type="button" disabled={enviando} onClick={() => setRecusando(true)} className={botaoSecundario}>Recusar</button>
          <button
            type="button"
            disabled={enviando}
            onClick={() => executar(() => api.certificados.aprovar(estagioId, c.id), `Certificado aprovado (+${c.horas}h).`)}
            className={botaoPrimario}
          >
            Aprovar +{c.horas}h
          </button>
        </div>
      )}
      {recusando && (
        <ModalRecusar
          certificado={c}
          enviando={enviando}
          aoFechar={() => setRecusando(false)}
          aoConfirmar={(motivo) => executar(() => api.certificados.recusar(estagioId, c.id, motivo), 'Certificado recusado.')}
        />
      )}
    </CartaoCertificado>
  );
}

export default function Certificados({ estagio, aoMudar }) {
  const lista = estagio.certificados;

  return (
    <section className="space-y-4">
      <h2 className="text-sm font-bold">
        Certificados de horas <span className="font-normal text-gray-500">(as horas só somam depois da sua aprovação)</span>
      </h2>
      {lista.length ? (
        <div className="grid gap-3 md:grid-cols-2">
          {lista.map((c) => <Avaliacao key={c.id} estagioId={estagio.id} certificado={c} aoMudar={aoMudar} />)}
        </div>
      ) : (
        <p className={`${card} px-4 py-6 text-center text-xs text-gray-500`}>O aluno ainda não enviou nenhum certificado.</p>
      )}
    </section>
  );
}
