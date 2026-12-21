import { useState } from 'react';
import BarraHoras from '../../components/BarraHoras';
import FormularioDocumento from '../../components/FormularioDocumento';
import LinkArquivo from '../../components/LinkArquivo';
import SeletorArquivo from '../../components/SeletorArquivo';
import { STATUS } from '../../components/documentos';
import { botaoPrimario, card } from '../../components/estilos';
import { useAvisos } from '../../contexts/AvisosContext';
import { useNotificacoes } from '../../contexts/NotificacoesContext';
import { useDados } from '../../hooks/useDados';
import { useDestaque } from '../../hooks/useDestaque';
import { api } from '../../services/api';
import Certificados from './Certificados';
import PedirOrientador from './PedirOrientador';

function Convite({ estagio, aoMudar }) {
  const avisar = useAvisos();
  const [enviando, setEnviando] = useState(false);

  async function aceitar() {
    setEnviando(true);
    try {
      aoMudar([await api.estagios.aceitar(estagio.id)]);
      avisar({ texto: 'Orientação aceita. Seu checklist está liberado.' });
    } catch (e) {
      avisar({ tom: 'erro', texto: e.message });
      setEnviando(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-xl space-y-4 rounded-lg border border-amber-300 bg-white p-6">
      <span className="inline-block rounded-md bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">Convite de orientação pendente</span>
      <h1 className="text-lg font-bold">Você foi vinculado a um estágio supervisionado</h1>
      <p className="text-xs text-gray-600">
        Orientador: <strong>{estagio.professor.nome}</strong> • Concedente: <strong>{estagio.empresa}</strong> • Modalidade: <strong>{estagio.modalidade}</strong> (meta: {estagio.horasMeta} horas).
        Aceite o vínculo abaixo para liberar o envio dos documentos.
      </p>
      <button onClick={aceitar} disabled={enviando} className={botaoPrimario}>Aceitar orientação e iniciar checklist</button>
    </div>
  );
}

function HorasEmAnalise({ certificados }) {
  const horas = certificados.reduce((total, c) => total + (c.status === 'pendente' ? c.horas : 0), 0);
  if (!horas) return null;
  return <p className="text-xs text-amber-700">+{horas}h aguardando aprovação do professor</p>;
}

function Documento({ estagioId, documento: d, aoMudar }) {
  const avisar = useAvisos();
  const [arquivo, setArquivo] = useState(null);
  const [empresaAssinou, setEmpresaAssinou] = useState(d.status === 'aguardando_professor');
  const [enviando, setEnviando] = useState(false);
  const [preenchendo, setPreenchendo] = useState(false);
  const s = STATUS[d.status];
  const precisaDeArquivo = !d.arquivoAluno || d.status === 'devolvido';

  async function enviar(e) {
    e.preventDefault();
    setEnviando(true);
    try {
      aoMudar([await api.documentos.enviar(estagioId, d.tipo, arquivo, empresaAssinou)]);
      setArquivo(null);
      avisar({ texto: `${d.codigo} enviado.` });
    } catch (e) {
      avisar({ tom: 'erro', texto: e.message });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div id={`doc-${d.tipo}`} data-status={d.status} className={`scroll-mt-24 space-y-4 rounded-lg border bg-white p-6 transition-shadow ${s.borda}`}>
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <span className="text-xs font-bold uppercase text-emerald-800">{d.codigo} • {d.fase}</span>
          <h3 className="text-sm font-bold">{d.titulo}</h3>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-2">
            {d.status !== 'aprovado' && (
              <button type="button" onClick={() => setPreenchendo(true)} className={`${botaoPrimario} !px-3 !py-1.5`}>✎ Preencher e baixar pronto (.docx)</button>
            )}
            <LinkArquivo url={`/api/modelos/${d.tipo}`}>↓ Baixar modelo em branco (.doc)</LinkArquivo>
          </div>
        </div>
        <span className={`self-start whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-semibold sm:self-auto ${s.selo}`}>{s.texto}</span>
      </div>

      {d.status === 'devolvido' && (
        <div className="rounded-md border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
          <strong>Ajuste solicitado pelo professor:</strong> {d.observacao}
        </div>
      )}

      {d.status === 'aprovado' ? (
        <div className="flex items-center justify-between gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
          <span className="font-medium">✓ Documento validado e assinado pelo Professor Orientador.</span>
          {d.arquivoProfessor && <LinkArquivo url={d.arquivoProfessor}>Visualizar documento final</LinkArquivo>}
        </div>
      ) : (
        <form onSubmit={enviar} className="space-y-3 rounded-md border border-gray-200 bg-gray-50 p-4 text-xs">
          {d.arquivoAluno && (
            <div className="flex items-center justify-between gap-2 rounded-md border border-gray-200 bg-white px-3 py-2">
              <span className="truncate text-gray-700">{d.status === 'devolvido' ? '📄 Arquivo devolvido' : '📄 Arquivo enviado'}</span>
              <LinkArquivo url={d.arquivoAluno}>Visualizar</LinkArquivo>
            </div>
          )}
          <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
            <SeletorArquivo
              arquivo={arquivo}
              aoEscolher={setArquivo}
              texto={d.status === 'devolvido' ? 'Escolher arquivo corrigido...' : d.arquivoAluno ? 'Substituir arquivo (opcional)...' : `Escolher arquivo (${d.codigo} assinado)...`}
            />
            <div className="flex items-center gap-3">
              <label className="inline-flex items-center gap-1.5 whitespace-nowrap text-gray-700">
                <input type="checkbox" checked={empresaAssinou} onChange={(e) => setEmpresaAssinou(e.target.checked)} className="accent-emerald-700" />
                Já assinado pela empresa
              </label>
              <button disabled={enviando || (precisaDeArquivo && !arquivo)} className={`${botaoPrimario} whitespace-nowrap`}>
                {enviando ? 'Enviando...' : 'Enviar para professor'}
              </button>
            </div>
          </div>
        </form>
      )}

      {preenchendo && <FormularioDocumento estagioId={estagioId} documento={d} aoFechar={() => setPreenchendo(false)} />}
    </div>
  );
}

export default function MeuEstagio() {
  const { versao } = useNotificacoes();
  const { dados, erro, atualizar } = useDados(api.estagios.listar, [versao]);
  const estagio = dados?.[0];
  useDestaque(Boolean(estagio));

  if (erro) return <p className="text-sm text-rose-600">{erro.message}</p>;
  if (!dados) return <p className="text-sm text-gray-500">Carregando...</p>;

  if (!estagio) return <PedirOrientador />;

  if (estagio.status === 'pendente') return <Convite estagio={estagio} aoMudar={atualizar} />;

  return (
    <div className="space-y-6">
      <section className={`${card} flex flex-col justify-between gap-6 p-6 md:flex-row md:items-center`}>
        <div className="space-y-1">
          <h1 className="text-xl font-bold">Meu Checklist de Estágio</h1>
          <p className="text-xs text-gray-500">
            Orientador: <strong className="text-gray-700">{estagio.professor.nome}</strong> • Concedente: <strong className="text-gray-700">{estagio.empresa}</strong>
          </p>
          <p className="text-xs text-gray-500">Apólice institucional: <strong className="text-gray-700">Seguros SURA nº 105</strong></p>
        </div>
        <div className="w-full space-y-2.5 rounded-md border border-gray-200 bg-gray-50 p-4 md:w-80">
          <BarraHoras cumpridas={estagio.horasCumpridas} meta={estagio.horasMeta} />
          <HorasEmAnalise certificados={estagio.certificados} />
        </div>
      </section>

      <Certificados estagio={estagio} aoMudar={atualizar} />

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold">Checklist de documentos</h2>
          <div className="flex flex-wrap gap-x-5 gap-y-1">
            <LinkArquivo url="/api/modelos/regulamento">Regulamento de estágio (PDF)</LinkArquivo>
            <LinkArquivo url="/api/modelos/apolice">Apólice do seguro (PDF)</LinkArquivo>
          </div>
        </div>
        {estagio.documentos.map((d) => (
          <Documento key={d.tipo} estagioId={estagio.id} documento={d} aoMudar={atualizar} />
        ))}
      </section>
    </div>
  );
}
