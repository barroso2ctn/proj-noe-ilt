import { useEffect, useRef, useState } from 'react';
import { useNotificacoes } from '../contexts/NotificacoesContext';
import { formatarData } from '../utils/datas';

const TIPOS = {
  convite:   { icone: '✉', classe: 'bg-amber-100 text-amber-700' },
  aceite:    { icone: '✓', classe: 'bg-emerald-100 text-emerald-700' },
  envio:     { icone: '↑', classe: 'bg-sky-100 text-sky-700' },
  aprovacao: { icone: '✓', classe: 'bg-emerald-100 text-emerald-700' },
  devolucao: { icone: '↩', classe: 'bg-rose-100 text-rose-700' },
  horas:     { icone: '⏱', classe: 'bg-indigo-100 text-indigo-700' },
  conclusao: { icone: '★', classe: 'bg-emerald-600 text-white' },
  info:      { icone: '•', classe: 'bg-gray-100 text-gray-600' },
};

export default function Sininho() {
  const { lista, naoLidas, abrir, marcarTodas } = useNotificacoes();
  const [aberto, setAberto] = useState(false);
  const area = useRef(null);

  useEffect(() => {
    if (!aberto) return;
    const fora = (e) => { if (!area.current.contains(e.target)) setAberto(false); };
    const esc = (e) => { if (e.key === 'Escape') setAberto(false); };
    document.addEventListener('pointerdown', fora);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', fora);
      document.removeEventListener('keydown', esc);
    };
  }, [aberto]);

  return (
    <div className="relative" ref={area}>
      <button
        onClick={() => setAberto(!aberto)}
        aria-label={`Notificações (${naoLidas} não lidas)`}
        aria-expanded={aberto}
        className={`relative rounded-lg p-2 hover:bg-gray-100 ${aberto ? 'bg-gray-100 text-gray-900' : 'text-gray-600'}`}
      >
        <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {naoLidas > 0 && (
          <span data-contador className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white ring-2 ring-white">
            {naoLidas > 9 ? '9+' : naoLidas}
          </span>
        )}
      </button>

      {aberto && (
        <div className="absolute right-0 z-40 mt-2 w-96 max-w-[calc(100vw-2rem)] overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg">
          <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
            <div>
              <span className="text-sm font-semibold">Notificações</span>
              <span className="ml-2 text-xs text-gray-500">
                {naoLidas > 0 ? `${naoLidas} não lida${naoLidas > 1 ? 's' : ''}` : 'tudo em dia'}
              </span>
            </div>
            {naoLidas > 0 && (
              <button onClick={marcarTodas} className="text-xs font-medium text-emerald-700 hover:underline">
                Marcar todas como lidas
              </button>
            )}
          </div>

          <div className="max-h-96 divide-y divide-gray-100 overflow-y-auto">
            {lista.length === 0 && (
              <div className="px-4 py-10 text-center">
                <p className="text-sm font-medium text-gray-700">Nenhuma notificação</p>
                <p className="mt-1 text-xs text-gray-500">Avisos de convites, envios e aprovações aparecem aqui.</p>
              </div>
            )}
            {lista.map((n) => {
              const t = TIPOS[n.tipo] ?? TIPOS.info;
              return (
                <button
                  key={n.id}
                  data-notificacao
                  onClick={() => { setAberto(false); abrir(n); }}
                  className={`flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-gray-50 ${n.lida ? '' : 'bg-emerald-50/50'}`}
                >
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${t.classe}`}>{t.icone}</span>
                  <span className="min-w-0 flex-1">
                    <span className={`block text-xs leading-snug ${n.lida ? 'text-gray-600' : 'font-medium'}`}>{n.texto}</span>
                    <span className="mt-1 block text-[11px] text-gray-400">{formatarData(n.criadaEm)}</span>
                  </span>
                  {!n.lida && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-600" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
