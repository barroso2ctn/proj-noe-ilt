import { useEffect, useState } from 'react';
import CampoFormulario from '../../components/CampoFormulario';
import { botaoPrimario, card } from '../../components/estilos';
import { useAvisos } from '../../contexts/AvisosContext';
import { useDados } from '../../hooks/useDados';
import { api } from '../../services/api';

// Dados do orientador que entram sozinhos nos anexos de todos os orientandos: telefones e portaria
// (Termo e Plano) e turma e turno (Ficha de Horas). Nome e e-mail vêm do cadastro.
export default function MeusDados() {
  const avisar = useAvisos();
  const { dados, erro, atualizar } = useDados(api.perfil.buscar, []);
  const [valores, setValores] = useState({});
  const [falha, setFalha] = useState(null);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => { if (dados) setValores(dados.valores); }, [dados]);

  if (erro) return <p className="text-sm text-rose-600">{erro.message}</p>;
  if (!dados) return null;

  const incompleto = dados.blocos.some((b) => b.campos.some((c) => !c.opcional && !dados.valores[c.chave]));

  async function salvar(e) {
    e.preventDefault();
    setSalvando(true);
    setFalha(null);
    try {
      atualizar(await api.perfil.salvar(valores));
      avisar({ texto: 'Seus dados foram salvos.' });
    } catch (e) {
      setFalha(e);
    } finally {
      setSalvando(false);
    }
  }

  return (
    <form onSubmit={salvar} className={`${card} space-y-4 p-6 ${incompleto ? '!border-amber-300' : ''}`}>
      <div>
        <h2 className="text-sm font-bold">Meus dados para os documentos</h2>
        <p className="mt-0.5 text-xs text-gray-500">
          Entram automaticamente nos anexos de todos os seus orientandos. Nome e e-mail vêm do seu cadastro ({dados.nome}, {dados.email}).
          {incompleto && <strong className="text-amber-700"> Falta preencher: sem isso, esses campos saem em branco nos documentos.</strong>}
        </p>
      </div>
      {dados.blocos.map((bloco) => (
        <fieldset key={bloco.titulo} className="space-y-3 rounded-md border border-gray-200 p-4">
          <legend className="px-1.5 text-xs font-bold uppercase tracking-wide text-emerald-800">{bloco.titulo}</legend>
          <div className="grid gap-x-4 gap-y-3 md:grid-cols-3">
            {bloco.campos.map((spec) => (
              <CampoFormulario key={spec.chave} spec={{ ...spec, larga: false }} valor={valores[spec.chave]} aoMudar={(v) => { setValores((x) => ({ ...x, [spec.chave]: v })); setFalha(null); }} erro={falha?.campo === spec.chave} />
            ))}
          </div>
        </fieldset>
      ))}
      {falha && <p role="alert" className="text-xs text-rose-600">{falha.message}</p>}
      <button disabled={salvando} className={botaoPrimario}>{salvando ? 'Salvando...' : 'Salvar meus dados'}</button>
    </form>
  );
}
