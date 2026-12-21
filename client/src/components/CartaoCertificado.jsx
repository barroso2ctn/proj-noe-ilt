import LinkArquivo from './LinkArquivo';
import { formatarData } from '../utils/datas';

const STATUS = {
  pendente: { texto: 'Aguardando professor', selo: 'bg-amber-100 text-amber-800',     borda: 'border-amber-300' },
  aprovado: { texto: 'Aprovado ✓',           selo: 'bg-emerald-100 text-emerald-800', borda: 'border-emerald-200' },
  recusado: { texto: 'Recusado',             selo: 'bg-rose-100 text-rose-800',       borda: 'border-rose-200' },
};

// Um certificado na lista. O professor passa os botões de avaliação como children.
export default function CartaoCertificado({ certificado: c, children }) {
  const s = STATUS[c.status];

  return (
    <div id={`doc-cert-${c.id}`} data-certificado={c.status} className={`scroll-mt-24 space-y-3 rounded-md border bg-white p-4 text-xs transition-shadow ${s.borda}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="break-words text-sm font-bold">{c.titulo}</h3>
          <p className="mt-0.5 text-gray-500">
            <strong className="text-gray-700">{c.horas}h</strong> • enviado {formatarData(c.enviadoEm)}
          </p>
        </div>
        <span className={`whitespace-nowrap rounded-md px-2.5 py-1 font-semibold ${s.selo}`}>{s.texto}</span>
      </div>

      <p className="whitespace-pre-line break-words text-gray-700">{c.descricao}</p>

      {c.status === 'recusado' && (
        <div className="rounded-md border border-rose-200 bg-rose-50 p-3 text-rose-800">
          <strong>Motivo da recusa:</strong> {c.observacao}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3">
        <LinkArquivo url={c.arquivo}>Visualizar certificado</LinkArquivo>
        {children}
      </div>
    </div>
  );
}
