import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';

// Quando a URL termina em #doc-anexo2 (vindo de uma notificação), rola até o documento e o destaca
export function useDestaque(pronto) {
  const { hash, key } = useLocation();
  const feito = useRef(null);

  useEffect(() => {
    if (!pronto || !hash.startsWith('#doc-') || feito.current === key) return;
    const el = document.getElementById(hash.slice(1));
    if (!el) return;
    feito.current = key;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const classes = ['ring-2', 'ring-emerald-500', 'ring-offset-2'];
    el.classList.add(...classes);
    setTimeout(() => el.classList.remove(...classes), 2500);
  }, [pronto, hash, key]);
}
