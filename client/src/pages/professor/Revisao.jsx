import { useState } from 'react';
import { Link, useParams } from 'react-router';
import BarraHoras from '../../components/BarraHoras';
import LinkArquivo from '../../components/LinkArquivo';
import Modal from '../../components/Modal';
import SeletorArquivo from '../../components/SeletorArquivo';
import { STATUS } from '../../components/documentos';
import { botaoPerigo, botaoPrimario, botaoSecundario, card } from '../../components/estilos';
import { useAvisos } from '../../contexts/AvisosContext';
import { useNotificacoes } from '../../contexts/NotificacoesContext';
import { useDados } from '../../hooks/useDados';
import { useDestaque } from '../../hooks/useDestaque';
import { api } from '../../services/api';
import Certificados from './Certificados';

function Etapas({ status }) {
  const feitas = STATUS[status].etapas;
  const nomes = ['1. Aluno', '2. Empresa', '3. Professor'];

  return (
    <div className="flex flex-wrap items-center gap-1.5 text-xs">
      {nomes.map((nome, i) => {
        const feita = i < feitas;
        const minhaVez = i === 2 && status === 'aguardando_professor';
        return (
          <span key={nome} className="contents">
            {i > 0 && <span className="text-gray-300">→</span>}
            <span className={`whitespace-nowrap rounded-md px-2 py-1 ${feita ? 'bg-emerald-100 font-semibold text-emerald-800' : minhaVez ? 'bg-amber-100 font-bold text-amber-800' : 'bg-gray-100 text-gray-500'}`}>
              {nome} {feita ? '✓' : minhaVez ? '(sua vez)' : i === 2 ? '🔒' : '⏳'}
            </span>
          </span>
        );
      })}
    </div>
  );
}

function ModalDevolver({ documento, aoFechar, aoConfirmar, enviando }) {
  const [motivo, setMotivo] = useState('');

  return (
    <Modal titulo={`Devolver o ${documento.codigo} para correção`} aoFechar={aoFechar}>
      <form onSubmit={(e) => { e.preventDefault(); aoConfirmar(motivo); }}>
        <label className="block text-xs font-semibold text-gray-700">
          O que o aluno precisa corrigir?
          <textarea
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            autoFocus
            maxLength={500}
            rows={4}
            placeholder="Ex: falta a assinatura do supervisor na página 2"
            className="mt-1.5 w-full rounded-md border border-gray-300 p-3 text-sm font-normal outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20"
          />
        </label>
        <p className="mt-1 text-right text-[11px] text-gray-400">{motivo.length}/500</p>
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" onClick={aoFechar} className={botaoSecundario}>Cancelar</button>
          <button disabled={!motivo.trim() || enviando} className={botaoPerigo}>Devolver documento</button>
        </div>
      </form>
    </Modal>
  );
}

function Documento({ estagioId, documento: d, aoMudar }) {
  const avisar = useAvisos();
  const [arquivo, setArquivo] = useState(null);
  const [devolvendo, setDevolvendo] = useState(false);
  const [enviando, setEnviando] = useState(false);

  async function executar(acao, mensagem) {
    setEnviando(true);
    try {
      aoMudar(await acao());
      setArquivo(null);
      setDevolvendo(false);
      avisar({ texto: mensagem });
    } catch (e) {
      avisar({ tom: 'erro', texto: e.message });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div id={`doc-${d.tipo}`} data-status={d.status} className={`scroll-mt-24 space-y-4 rounded-lg border bg-white p-6 transition-shadow ${STATUS[d.status].borda}`}>
      <div className="flex flex-col justify-between gap-3 border-b border-gray-100 pb-4 md:flex-row md:items-center">
        <div>
          <span className="text-xs font-bold uppercase text-emerald-800">{d.codigo} • {d.fase}</span>
          <h3 className="text-sm font-bold">{d.titulo}</h3>
          <div className="mt-1.5">
            <LinkArquivo url={`/api/modelos/${d.tipo}`}>↓ Baixar modelo (.doc)</LinkArquivo>
          </div>
        </div>
        <Etapas status={d.status} />
      </div>

      {d.status === 'devolvido' && (
        <div className="rounded-md border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
          <strong>Devolvido para correção:</strong> {d.observacao}
        </div>
      )}

      <div className="grid gap-4 text-xs md:grid-cols-2">
        <div className="space-y-2 rounded-md border border-gray-200 bg-gray-50 p-4">
          <span className="block font-semibold text-gray-700">Documento enviado pelo aluno</span>
          {d.arquivoAluno ? (
            <div className="flex items-center justify-between gap-2 rounded-md border border-gray-200 bg-white px-3 py-2">
              <span className="truncate font-medium text-gray-800">📄 Arquivo do aluno</span>
              <LinkArquivo url={d.arquivoAluno}>Visualizar arquivo</LinkArquivo>
            </div>
          ) : (
            <p className="italic text-gray-400">Nenhum arquivo enviado pelo aluno.</p>
          )}
        </div>

        <div className="space-y-2 rounded-md border border-gray-200 bg-gray-50 p-4">
          <span className="block font-semibold text-gray-700">Assinatura do professor (3ª etapa)</span>
          {d.status === 'aprovado' ? (
            <div className="flex items-center justify-between gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-emerald-800">
              <span className="font-medium">✓ Aprovado e assinado</span>
              {d.arquivoProfessor && <LinkArquivo url={d.arquivoProfessor}>Abrir documento final</LinkArquivo>}
            </div>
          ) : d.status === 'aguardando_professor' ? (
            <div className="space-y-3">
              <p className="leading-relaxed text-gray-500">Baixe o arquivo do aluno, assine e anexe aqui a versão assinada por você.</p>
              <div className="flex">
                <SeletorArquivo arquivo={arquivo} aoEscolher={setArquivo} texto="Anexar arquivo assinado (obrigatório)..." />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" disabled={enviando} onClick={() => setDevolvendo(true)} className={botaoSecundario}>Devolver p/ correção</button>
                <button
                  type="button"
                  disabled={enviando || !arquivo}
                  title={arquivo ? undefined : 'Anexe o arquivo assinado para aprovar'}
                  onClick={() => executar(() => api.documentos.aprovar(estagioId, d.tipo, arquivo), `${d.codigo} aprovado e assinado.`)}
                  className={botaoPrimario}
                >
                  Aprovar e assinar
                </button>
              </div>
            </div>
          ) : (
            <p className="text-gray-400">Bloqueado: aguarde o aluno enviar o arquivo assinado por ele e pela empresa.</p>
          )}
        </div>
      </div>

      {devolvendo && (
        <ModalDevolver
          documento={d}
          enviando={enviando}
          aoFechar={() => setDevolvendo(false)}
          aoConfirmar={(motivo) => executar(() => api.documentos.devolver(estagioId, d.tipo, motivo), `${d.codigo} devolvido para correção.`)}
        />
      )}
    </div>
  );
}

export default function Revisao() {
  const { id } = useParams();
  const { versao } = useNotificacoes();
  const { dados, erro, atualizar } = useDados(() => api.estagios.buscar(id), [id, versao]);
  const estagio = dados && String(dados.id) === id ? dados : null;
  useDestaque(Boolean(estagio));

  const voltar = (
    <Link to="/professor/orientandos" className="text-xs font-semibold text-emerald-700 hover:underline">← Voltar para Meus Orientandos</Link>
  );

  if (erro) {
    return (
      <div className={`${card} space-y-3 p-8 text-center`}>
        <p className="text-sm text-gray-700">{erro.message}</p>
        {voltar}
      </div>
    );
  }
  if (!estagio) return <p className="text-sm text-gray-500">Carregando...</p>;

  return (
    <div className="space-y-6">
      <section className={`${card} space-y-4 p-6`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          {voltar}
          <span className="text-xs text-gray-500">Apólice institucional: <strong className="text-gray-700">Seguros SURA nº 105</strong></span>
        </div>
        <div className="flex flex-col justify-between gap-4 border-t border-gray-100 pt-4 md:flex-row md:items-center">
          <div>
            <h1 className="text-xl font-bold">{estagio.aluno.nome}</h1>
            <p className="mt-1 text-xs text-gray-500">
              Matrícula {estagio.aluno.matricula} • Concedente: <strong className="text-gray-700">{estagio.empresa}</strong> ({estagio.modalidade})
            </p>
          </div>
          <div className="w-full rounded-md border border-gray-200 bg-gray-50 p-4 md:w-80">
            <p className="mb-2 text-xs font-semibold text-gray-700">Carga horária</p>
            <BarraHoras cumpridas={estagio.horasCumpridas} meta={estagio.horasMeta} />
          </div>
        </div>
      </section>

      <Certificados estagio={estagio} aoMudar={atualizar} />

      <section className="space-y-4">
        <h2 className="text-sm font-bold">
          Checklist de documentos <span className="font-normal text-gray-500">(ordem: 1º Aluno → 2º Empresa → 3º Professor)</span>
        </h2>
        {estagio.documentos.map((d) => (
          <Documento key={d.tipo} estagioId={estagio.id} documento={d} aoMudar={atualizar} />
        ))}
      </section>
    </div>
  );
}
