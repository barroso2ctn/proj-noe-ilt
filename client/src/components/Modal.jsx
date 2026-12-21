import { useEffect, useRef } from 'react';

// Usa o <dialog> nativo: já cuida do foco e do Esc
export default function Modal({ titulo, aoFechar, largura = 'max-w-md', children }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el.open) el.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      onCancel={(e) => { e.preventDefault(); aoFechar(); }}
      className={`m-auto max-h-[92vh] w-full ${largura} overflow-y-auto rounded-lg border border-gray-200 p-6 shadow-lg backdrop:bg-gray-900/40`}
    >
      <h2 className="text-base font-bold text-gray-900">{titulo}</h2>
      <div className="mt-4">{children}</div>
    </dialog>
  );
}
