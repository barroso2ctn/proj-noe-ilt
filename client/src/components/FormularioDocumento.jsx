import { useEffect, useState } from 'react';
import { useAvisos } from '../contexts/AvisosContext';
import { api } from '../services/api';
import CampoFormulario from './CampoFormulario';
import Modal from './Modal';
import { botaoPrimario, botaoSecundario } from './estilos';

function baixar({ blob, nome }) {
  const endereco = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = endereco;
  a.download = nome;
  a.click();
  setTimeout(() => URL.revokeObjectURL(endereco), 60_000);
}

function Blocos({ blocos, valores, aoMudar, erro }) {
  return blocos.map((bloco) => (
    <fieldset key={bloco.titulo} className="space-y-3 rounded-md border border-gray-200 p-4">
      <legend className="px-1.5 text-xs font-bold uppercase tracking-wide text-emerald-800">{bloco.titulo}</legend>
      <div className="grid gap-x-4 gap-y-3 md:grid-cols-2">
        {bloco.campos.map((spec) => (
          <CampoFormulario key={spec.chave} spec={spec} valor={valores[spec.chave]} aoMudar={(v) => aoMudar(spec.chave, v)} erro={erro?.campo === spec.chave} />
        ))}
      </div>
    </fieldset>
  ));
}

// O que o sistema já sabe e coloca no documento sozinho
function Automaticos({ aluno, professor }) {
  const { faltam } = professor;
  return (
    <div className="space-y-1 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
      <p><strong>Aluno:</strong> {aluno.nome} • Mat. {aluno.matricula} • {aluno.email}</p>
      <p><strong>Orientador:</strong> {professor.nome} • {professor.email}{professor.telefone && ` • ${professor.telefone}`}{professor.portaria && ` • Portaria ${professor.portaria}`}</p>
      {faltam.length > 0 && (
        <p className="text-amber-800">O orientador ainda não cadastrou {faltam.join(' e ')}; {faltam.length > 1 ? 'esses campos saem' : 'esse campo sai'} em branco no documento.</p>
      )}
    </div>
  );
}

export default function FormularioDocumento({ estagioId, documento, aoFechar }) {
  const avisar = useAvisos();
  const [form, setForm] = useState(null);
  const [valores, setValores] = useState({});
  const [passo, setPasso] = useState('aluno');
  const [comEmpresa, setComEmpresa] = useState(null); // null = ainda não respondeu
  const [erro, setErro] = useState(null);
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    api.formularios.buscar(estagioId, documento.tipo)
      .then((dados) => {
        setForm(dados);
        setValores(dados.valores);
        setComEmpresa(dados.passos.empresa ? (dados.empresaPreenchida ? true : null) : false);
      })
      .catch((e) => setErro(e));
  }, [estagioId, documento.tipo]);

  const mudar = (chave, valor) => { setValores((v) => ({ ...v, [chave]: valor })); setErro(null); };
  const corpo = { valores, comEmpresa: comEmpresa === true };
  const temEmpresa = Boolean(form?.passos.empresa);

  // Um erro de validação pode estar no outro passo: leva a pessoa até ele
  function tratarErro(e) {
    setErro(e);
    const noEmpresa = form?.passos.empresa?.some((b) => b.campos.some((c) => c.chave === e.campo));
    if (e.campo) setPasso(noEmpresa ? 'empresa' : 'aluno');
  }

  async function acao(fn) {
    setOcupado(true);
    setErro(null);
    try { await fn(); } catch (e) { tratarErro(e); } finally { setOcupado(false); }
  }

  const salvarRascunho = () => acao(async () => {
    await api.formularios.salvar(estagioId, documento.tipo, corpo);
    avisar({ texto: 'Rascunho salvo.' });
  });

  const gerar = () => acao(async () => {
    baixar(await api.formularios.gerar(estagioId, documento.tipo, corpo));
    avisar({ texto: `${documento.codigo} gerado. Confira, imprima e colete as assinaturas.` });
    aoFechar();
  });

  const continuar = () => { setPasso('empresa'); setErro(null); };

  return (
    <Modal titulo={`${documento.codigo} • ${documento.titulo}`} aoFechar={aoFechar} largura="max-w-3xl">
      {!form ? (
        <p className="text-sm text-gray-500">{erro ? erro.message : 'Carregando...'}</p>
      ) : (
        <div className="space-y-4">
          <Automaticos aluno={form.aluno} professor={form.professor} />

          {temEmpresa && comEmpresa === true && (
            <p className="text-xs font-semibold text-gray-500">Passo {passo === 'aluno' ? 1 : 2} de 2 • {passo === 'aluno' ? 'Seus dados' : 'Dados da empresa'}</p>
          )}

          {passo === 'aluno' && (
            <>
              <Blocos blocos={form.passos.aluno} valores={valores} aoMudar={mudar} erro={erro} />

              {temEmpresa && (
                <fieldset className="space-y-2 rounded-md border border-amber-300 bg-amber-50 p-4 text-xs">
                  <legend className="px-1.5 text-xs font-bold uppercase tracking-wide text-amber-800">Dados da empresa</legend>
                  <p className="font-semibold text-gray-800">Você tem os dados da empresa?</p>
                  {[[true, 'Sim, quero preencher agora'], [false, 'Não, gerar o documento com a parte da empresa em branco']].map(([valor, texto]) => (
                    <label key={String(valor)} className="flex items-center gap-2 text-gray-700">
                      <input type="radio" name="comEmpresa" checked={comEmpresa === valor} onChange={() => setComEmpresa(valor)} className="accent-emerald-700" />
                      {texto}
                    </label>
                  ))}
                  {comEmpresa === false && <p className="text-gray-500">A empresa preenche à mão depois, ou você volta aqui e gera de novo quando tiver os dados.</p>}
                </fieldset>
              )}
            </>
          )}

          {passo === 'empresa' && <Blocos blocos={form.passos.empresa} valores={valores} aoMudar={mudar} erro={erro} />}

          {erro && <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">{erro.message}</p>}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-200 pt-4">
            <button type="button" onClick={aoFechar} className={botaoSecundario}>Cancelar</button>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={salvarRascunho} disabled={ocupado} className={botaoSecundario}>Salvar rascunho</button>
              {passo === 'empresa' && <button type="button" onClick={() => setPasso('aluno')} disabled={ocupado} className={botaoSecundario}>← Voltar</button>}
              {passo === 'aluno' && comEmpresa === true ? (
                <button type="button" onClick={continuar} disabled={ocupado} className={botaoPrimario}>Continuar: dados da empresa →</button>
              ) : (
                <button type="button" onClick={gerar} disabled={ocupado || comEmpresa === null} className={botaoPrimario}>
                  {ocupado ? 'Gerando...' : '↓ Gerar e baixar (.docx)'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
