import { useCallback, useEffect, useRef, useState } from 'react';

// Busca dados da API e refaz a busca sempre que alguma dependência muda.
// atualizar(valor) substitui os dados na hora (ex.: com a resposta de um POST).
export function useDados(buscar, deps) {
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState(null);
  const pedido = useRef(0);

  useEffect(() => {
    const atual = ++pedido.current;
    buscar()
      .then((r) => { if (atual === pedido.current) { setDados(r); setErro(null); } })
      .catch((e) => { if (atual === pedido.current) setErro(e); });
  }, deps);

  const atualizar = useCallback((valor) => {
    pedido.current++; // descarta uma busca antiga que ainda esteja a caminho
    setDados(valor);
    setErro(null);
  }, []);

  return { dados, erro, atualizar };
}
