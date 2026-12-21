export default function BarraHoras({ cumpridas, meta, apagada = false }) {
  const pct = Math.min(100, Math.round((cumpridas / meta) * 100));
  const faltam = Math.max(0, meta - cumpridas);
  const cor = apagada ? 'text-gray-400' : faltam ? 'text-amber-700' : 'text-emerald-700';

  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-2 text-xs">
        <span className={`whitespace-nowrap font-semibold ${apagada ? 'text-gray-400' : 'text-gray-800'}`}>{cumpridas}h / {meta}h</span>
        <span className={`whitespace-nowrap font-medium ${cor}`}>{faltam ? `Faltam ${faltam}h` : 'Meta cumprida'}</span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-gray-200">
        <div className="h-1.5 rounded-full bg-emerald-600 transition-all" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
