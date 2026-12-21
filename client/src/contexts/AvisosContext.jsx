import { createContext, useCallback, useContext, useRef, useState } from 'react';

const AvisosContext = createContext(null);

// Avisos flutuantes no canto da tela: sucesso, erro e notificações novas
export function AvisosProvider({ children }) {
  const [avisos, setAvisos] = useState([]);
  const proximoId = useRef(1);

  const fechar = useCallback((id) => setAvisos((lista) => lista.filter((a) => a.id !== id)), []);

  const avisar = useCallback((aviso) => {
    const id = proximoId.current++;
    setAvisos((lista) => [...lista.slice(-3), { tom: 'sucesso', ...aviso, id }]);
    setTimeout(() => fechar(id), 6000);
  }, [fechar]);

  return (
    <AvisosContext.Provider value={avisar}>
      {children}
      <div aria-live="polite" className="fixed bottom-6 right-6 z-50 flex w-80 max-w-[calc(100vw-3rem)] flex-col gap-3">
        {avisos.map((a) => (
          <div key={a.id} data-aviso className="flex items-start gap-3 rounded-lg border border-gray-200 bg-white p-4 shadow-lg">
            <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${a.tom === 'erro' ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'}`}>
              {a.icone ?? (a.tom === 'erro' ? '!' : '✓')}
            </span>
            <div className="min-w-0 flex-1">
              {a.titulo && <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">{a.titulo}</p>}
              <p className="text-xs font-medium leading-snug">{a.texto}</p>
              {a.acao && (
                <button onClick={() => { fechar(a.id); a.acao(); }} className="mt-2 text-xs font-semibold text-emerald-700 hover:underline">
                  Ver agora →
                </button>
              )}
            </div>
            <button onClick={() => fechar(a.id)} aria-label="Fechar" className="text-lg leading-none text-gray-400 hover:text-gray-700">×</button>
          </div>
        ))}
      </div>
    </AvisosContext.Provider>
  );
}

export const useAvisos = () => useContext(AvisosContext);
