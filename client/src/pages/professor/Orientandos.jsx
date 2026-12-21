import { useState } from 'react';
import { Link } from 'react-router';
import BarraHoras from '../../components/BarraHoras';
import { botaoPrimario, campo, card } from '../../components/estilos';
import { useAvisos } from '../../contexts/AvisosContext';
import { useNotificacoes } from '../../contexts/NotificacoesContext';
import { useDados } from '../../hooks/useDados';
import { api } from '../../services/api';
import MeusDados from './MeusDados';
import Pedidos from './Pedidos';

function FormVinculo({ aoVincular }) {
  const avisar = useAvisos();
  const [matricula, setMatricula] = useState('');
  const [empresa, setEmpresa] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function vincular(e) {
    e.preventDefault();
    setErro('');
    setEnviando(true);
    try {
      const novo = await api.estagios.vincular(matricula.trim(), empresa.trim());
      aoVincular(novo);
      setMatricula('');
      setEmpresa('');
      avisar({ texto: `Convite enviado para ${novo.aluno.nome}.` });
    } catch (e) {
      setErro(e.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={vincular} className="space-y-2">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="flex-1 text-xs font-semibold text-gray-700 sm:w-48">
          <span className="mb-1.5 block">Matrícula do aluno</span>
          <input name="alunoMatricula" value={matricula} onChange={(e) => { setMatricula(e.target.value); setErro(''); }} required placeholder="Ex: 2022003" className={`${campo(false)} font-normal`} />
        </label>
        <label className="flex-1 text-xs font-semibold text-gray-700 sm:w-56">
          <span className="mb-1.5 block">Empresa concedente</span>
          <input name="empresa" value={empresa} onChange={(e) => { setEmpresa(e.target.value); setErro(''); }} required maxLength={200} placeholder="Ex: Vale S.A." className={`${campo(false)} font-normal`} />
        </label>
        <button disabled={enviando} className={`${botaoPrimario} h-11 whitespace-nowrap !text-sm`}>+ Vincular orientando</button>
      </div>
      {erro && <p role="alert" className="text-xs text-rose-600">{erro}</p>}
    </form>
  );
}

function Linha({ estagio }) {
  const pendente = estagio.status === 'pendente';
  const aprovados = estagio.documentos.filter((d) => d.status === 'aprovado').length;
  const paraAssinar = estagio.documentos.filter((d) => d.status === 'aguardando_professor').length;
  const paraAvaliar = estagio.certificados.filter((c) => c.status === 'pendente').length;
  const celula = 'px-6 py-5 align-middle';

  return (
    <tr className={pendente ? 'bg-gray-50/60' : 'hover:bg-gray-50'}>
      <td className={celula}>
        <p className="font-semibold">{estagio.aluno.nome}</p>
        <p className="mt-0.5 whitespace-nowrap text-xs text-gray-500">Mat. {estagio.aluno.matricula} • {estagio.modalidade}</p>
      </td>
      <td className={`${celula} text-sm text-gray-700`}>{estagio.empresa}</td>
      <td className={`${celula} text-xs`}>
        {pendente ? (
          <span className="inline-block whitespace-nowrap rounded-md bg-amber-100 px-2.5 py-1 font-medium text-amber-800">Aguardando aceite do aluno</span>
        ) : (
          <>
            <p className="whitespace-nowrap font-semibold text-gray-800">{aprovados}/4 documentos aprovados</p>
            {paraAssinar > 0 ? (
              <span className="mt-1.5 inline-block whitespace-nowrap rounded-md bg-amber-100 px-2 py-0.5 font-medium text-amber-800">{paraAssinar} aguardando sua assinatura</span>
            ) : (
              <p className="mt-1 text-gray-500">{aprovados === 4 ? 'Checklist concluído' : 'Em andamento'}</p>
            )}
          </>
        )}
      </td>
      <td className={celula}>
        <BarraHoras cumpridas={estagio.horasCumpridas} meta={estagio.horasMeta} apagada={pendente} />
        {paraAvaliar > 0 && (
          <span className="mt-2 inline-block rounded-md bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
            {paraAvaliar} {paraAvaliar > 1 ? 'certificados' : 'certificado'} para avaliar
          </span>
        )}
      </td>
      <td className={`${celula} text-right`}>
        {pendente ? (
          <span className="inline-block whitespace-nowrap rounded-md border border-gray-200 px-3 py-2 text-xs font-medium text-gray-400">Convite enviado</span>
        ) : (
          <Link to={`/professor/estagios/${estagio.id}`} className={`${botaoPrimario} inline-block whitespace-nowrap`}>Revisar checklist</Link>
        )}
      </td>
    </tr>
  );
}

export default function Orientandos() {
  const { versao } = useNotificacoes();
  const [recarga, setRecarga] = useState(0);
  const { dados: estagios, erro, atualizar } = useDados(api.estagios.listar, [versao, recarga]);
  const { dados: pedidos } = useDados(api.solicitacoes.recebidas, [versao, recarga]);

  return (
    <div className="space-y-6">
      <section className={`${card} flex flex-col gap-6 p-6 lg:flex-row lg:items-end lg:justify-between`}>
        <div className="space-y-2">
          <h1 className="text-xl font-bold">Meus Orientandos</h1>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
            <span className="whitespace-nowrap">Meta obrigatória: <strong className="text-gray-700">170 horas</strong></span>
            <span className="whitespace-nowrap">Apólice institucional: <strong className="text-gray-700">Seguros SURA nº 105</strong></span>
          </div>
        </div>
        <FormVinculo aoVincular={(novo) => atualizar([...(estagios ?? []), novo])} />
      </section>

      <MeusDados />

      <Pedidos pedidos={pedidos} aoResponder={() => setRecarga((n) => n + 1)} />

      <section className={`${card} overflow-hidden`}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50 text-xs font-semibold uppercase tracking-wide text-gray-500">
                <th className="w-[26%] px-6 py-3">Discente</th>
                <th className="w-[22%] px-6 py-3">Concedente</th>
                <th className="w-[22%] px-6 py-3">Checklist (4 anexos)</th>
                <th className="w-[18%] px-6 py-3">Horas</th>
                <th className="px-6 py-3 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {estagios?.map((e) => <Linha key={e.id} estagio={e} />)}
              {(!estagios || estagios.length === 0) && (
                <tr>
                  <td colSpan="5" className="px-6 py-10 text-center text-sm text-gray-500">
                    {erro ? erro.message : estagios ? 'Nenhum orientando vinculado ainda.' : 'Carregando...'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
