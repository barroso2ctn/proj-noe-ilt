import { botaoSecundario, campo } from './estilos';

const entrada = (erro) => campo(erro).replace('h-11', 'h-10');
const areaTexto = (erro) => `${campo(erro).replace('h-11', 'min-h-24 py-2')} resize-y`;

const TIPO_HTML = { data: 'date', hora: 'time', email: 'email', tel: 'tel' };

function Entrada({ spec, valor, aoMudar, erro }) {
  const comum = { value: valor ?? '', onChange: (e) => aoMudar(e.target.value), maxLength: spec.max };

  if (spec.tipo === 'area') return <textarea {...comum} rows={5} className={areaTexto(erro)} />;

  if (spec.tipo === 'selecao') {
    return (
      <select value={valor ?? ''} onChange={(e) => aoMudar(e.target.value)} className={entrada(erro)}>
        <option value="">Selecione...</option>
        {spec.opcoes.map(([v, texto]) => <option key={v} value={v}>{texto}</option>)}
      </select>
    );
  }

  const inputMode = { numero: 'numeric', cpf: 'numeric', cnpj: 'numeric' }[spec.tipo];
  const marcador = { cpf: '000.000.000-00', cnpj: '00.000.000/0000-00', tel: '(94) 90000-0000' }[spec.tipo];
  return <input type={TIPO_HTML[spec.tipo] ?? 'text'} inputMode={inputMode} placeholder={marcador} {...comum} className={entrada(erro)} />;
}

// Tabela editável: cada linha é um item (um dia da ficha de horas, uma atividade do cronograma...)
function Lista({ spec, valor, aoMudar, erro }) {
  const linhas = valor ?? [];
  const vazia = Object.fromEntries(Object.entries(spec.colunas).map(([nome, c]) => [nome, c.tipo === 'sim' ? false : '']));
  const mudar = (n, nome, v) => aoMudar(linhas.map((l, i) => (i === n ? { ...l, [nome]: v } : l)));

  return (
    <div className={`space-y-2 rounded-md border p-3 ${erro ? 'border-rose-400 bg-rose-50/40' : 'border-gray-200 bg-gray-50'}`}>
      {linhas.length === 0 && <p className="text-xs text-gray-500">Nenhuma linha ainda.</p>}
      {linhas.map((linha, n) => (
        <div key={n} className="flex flex-wrap items-end gap-2 rounded-md border border-gray-200 bg-white p-2">
          {Object.entries(spec.colunas).map(([nome, coluna]) => (
            coluna.tipo === 'sim' ? (
              <label key={nome} className="inline-flex h-10 items-center gap-1.5 text-xs text-gray-700">
                <input type="checkbox" checked={Boolean(linha[nome])} onChange={(e) => mudar(n, nome, e.target.checked)} className="accent-emerald-700" />
                {coluna.rotulo}
              </label>
            ) : (
              <label key={nome} className={`text-[11px] font-semibold text-gray-600 ${coluna.tipo === 'texto' ? 'min-w-48 flex-1' : ''}`}>
                <span className="mb-1 block">{coluna.rotulo}</span>
                <Entrada spec={coluna} valor={linha[nome]} aoMudar={(v) => mudar(n, nome, v)} />
              </label>
            )
          ))}
          <button type="button" aria-label={`Remover linha ${n + 1}`} onClick={() => aoMudar(linhas.filter((_, i) => i !== n))}
            className="h-10 rounded-md px-2.5 text-sm text-gray-400 hover:bg-rose-50 hover:text-rose-600">✕</button>
        </div>
      ))}
      <button type="button" disabled={linhas.length >= spec.max} onClick={() => aoMudar([...linhas, { ...vazia }])} className={botaoSecundario}>
        + Adicionar linha
      </button>
    </div>
  );
}

export default function CampoFormulario({ spec, valor, aoMudar, erro }) {
  const larga = spec.larga || spec.tipo === 'area' || spec.tipo === 'lista';
  const Envoltorio = spec.tipo === 'lista' ? 'div' : 'label'; // a lista tem vários controles: label não serve
  return (
    <div className={larga ? 'md:col-span-2' : ''} data-campo={spec.chave}>
      <Envoltorio className="block text-xs font-semibold text-gray-700">
        <span className="mb-1.5 block">{spec.rotulo}</span>
        {spec.tipo === 'lista'
          ? <Lista spec={spec} valor={valor} aoMudar={aoMudar} erro={erro} />
          : <Entrada spec={spec} valor={valor} aoMudar={aoMudar} erro={erro} />}
      </Envoltorio>
      {spec.dica && <p className="mt-1 text-[11px] text-gray-500">{spec.dica}</p>}
    </div>
  );
}
