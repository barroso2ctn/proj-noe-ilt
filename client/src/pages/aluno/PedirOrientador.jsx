import { useState } from 'react';
import { botaoPrimario, botaoSecundario, campo, card } from '../../components/estilos';
import { useAvisos } from '../../contexts/AvisosContext';
import { useNotificacoes } from '../../contexts/NotificacoesContext';
import { useSessao } from '../../contexts/SessaoContext';
import { useDados } from '../../hooks/useDados';
import { api } from '../../services/api';

const buscar = async () => {
  const [orientadores, { pedido }] = await Promise.all([api.solicitacoes.orientadores(), api.solicitacoes.meuPedido()]);
  return { orientadores, pedido };
};

// Tela do discente que ainda não tem estágio: escolher um orientador e acompanhar o pedido
export default function PedirOrientador() {
  const avisar = useAvisos();
  const { usuario } = useSessao();
  const { versao } = useNotificacoes();
  const [recarga, setRecarga] = useState(0);
  const { dados, erro } = useDados(buscar, [versao, recarga]);
  const [professorId, setProfessorId] = useState('');
  const [empresa, setEmpresa] = useState('');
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
      setRecarga((n) => n + 1);
    }
  }

  if (erro) return <p className="text-sm text-rose-600">{erro.message}</p>;
  if (!dados) return <p className="text-sm text-gray-500">Carregando...</p>;

  const { orientadores, pedido } = dados;

  if (pedido?.status === 'pendente') {
    return (
      <div className="mx-auto w-full max-w-xl space-y-4 rounded-lg border border-amber-300 bg-white p-6">
        <span className="inline-block rounded-md bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">Aguardando resposta</span>
        <h1 className="text-lg font-bold">Seu pedido de orientação foi enviado</h1>
        <p className="text-xs text-gray-600">
          Orientador: <strong>{pedido.professor.nome}</strong> • Concedente: <strong>{pedido.empresa}</strong>.
          Assim que o professor aceitar, o seu checklist de estágio aparece aqui.
        </p>
        <button type="button" disabled={enviando} onClick={() => executar(() => api.solicitacoes.cancelar(pedido.id), 'Pedido cancelado.')} className={botaoSecundario}>
          Cancelar pedido
        </button>
      </div>
    );
  }

  function pedir(e) {
    e.preventDefault();
    executar(() => api.solicitacoes.criar(Number(professorId), empresa.trim()), 'Pedido enviado ao orientador.');
  }

  return (
    <div className={`${card} mx-auto w-full max-w-xl space-y-5 p-6`}>
      <div>
        <h1 className="text-lg font-bold">Escolha seu orientador</h1>
        <p className="mt-1 text-xs text-gray-500">
          Peça a um professor para ser o orientador do seu estágio. Se ele já combinou de te vincular, é só passar a sua matrícula (<strong>{usuario.matricula}</strong>).
        </p>
      </div>

      {pedido?.status === 'recusada' && (
        <div className="rounded-md border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
          <strong>{pedido.professor.nome} não aceitou o seu pedido:</strong> {pedido.motivo}
        </div>
      )}

      {orientadores.length ? (
        <form onSubmit={pedir} className="space-y-4 text-xs font-semibold text-gray-700">
          <label className="block">
            Orientador
            <select name="professorId" value={professorId} onChange={(e) => setProfessorId(e.target.value)} required className={`${campo(false)} mt-1.5 font-normal`}>
              <option value="">Selecione um professor...</option>
              {orientadores.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
            </select>
          </label>
          <label className="block">
            Empresa onde vai estagiar
            <input name="empresa" value={empresa} onChange={(e) => setEmpresa(e.target.value)} required maxLength={200} placeholder="Ex: Vale S.A." className={`${campo(false)} mt-1.5 font-normal`} />
          </label>
          <button disabled={enviando} className={`${botaoPrimario} h-11 w-full !text-sm`}>
            {enviando ? 'Enviando...' : 'Pedir orientação'}
          </button>
        </form>
      ) : (
        <p className="rounded-md border border-dashed border-gray-300 px-4 py-6 text-center text-xs text-gray-500">Ainda não há professores disponíveis. Procure a coordenação.</p>
      )}
    </div>
  );
}
