import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { api } from '../services/api';
import { useAvisos } from './AvisosContext';
import { useSessao } from './SessaoContext';

const INTERVALO = 10_000;
const NotificacoesContext = createContext(null);

function lerVistas(chave) {
  try { return new Set(JSON.parse(localStorage.getItem(chave) || '[]')); } catch { return new Set(); }
}

export function NotificacoesProvider({ children }) {
  const { usuario } = useSessao();
  const avisar = useAvisos();
  const navigate = useNavigate();
  const [lista, setLista] = useState([]);
  // versao muda quando chega notificação nova: as páginas usam isso para buscar os dados de novo
  const [versao, setVersao] = useState(0);
  const conhecidas = useRef(null);
  const usuarioId = usuario?.id;

  const abrir = useCallback(async (n) => {
    if (!n.lida) {
      setLista((atual) => atual.map((x) => (x.id === n.id ? { ...x, lida: true } : x)));
      api.notificacoes.marcarLida(n.id).catch(() => {});
    }
    if (n.link) navigate(n.link);
  }, [navigate]);

  const marcarTodas = useCallback(async () => {
    try {
      await api.notificacoes.marcarTodas();
      setLista((atual) => atual.map((x) => ({ ...x, lida: true })));
    } catch (e) {
      avisar({ tom: 'erro', texto: e.message });
    }
  }, [avisar]);

  useEffect(() => {
    setLista([]);
    conhecidas.current = null;
    if (!usuarioId) return;

    let ativo = true;
    const chaveVistas = `facsi_notifs_vistas_${usuarioId}`;

    async function buscar() {
      let novaLista;
      try { novaLista = await api.notificacoes.listar(); } catch { return; }
      if (!ativo) return;
      setLista(novaLista);

      const chave = (n) => `${n.id}:${n.criadaEm}`;
      const chaves = novaLista.map(chave);
      if (conhecidas.current && chaves.some((c) => !conhecidas.current.has(c))) setVersao((v) => v + 1);
      conhecidas.current = new Set(chaves);

      const vistas = lerVistas(chaveVistas);
      const novas = novaLista.filter((n) => !n.lida && !vistas.has(chave(n)));
      novas.slice(0, 3).reverse().forEach((n) =>
        avisar({ titulo: 'Nova notificação', texto: n.texto, icone: '🔔', acao: n.link ? () => abrir(n) : null })
      );
      if (novas.length) {
        novas.forEach((n) => vistas.add(chave(n)));
        localStorage.setItem(chaveVistas, JSON.stringify([...vistas].slice(-200)));
      }
    }

    buscar();
    const relogio = setInterval(() => { if (!document.hidden) buscar(); }, INTERVALO);
    const aoVoltar = () => { if (!document.hidden) buscar(); };
    document.addEventListener('visibilitychange', aoVoltar);
    return () => {
      ativo = false;
      clearInterval(relogio);
      document.removeEventListener('visibilitychange', aoVoltar);
    };
  }, [usuarioId, avisar, abrir]);

  const naoLidas = lista.filter((n) => !n.lida).length;
  useEffect(() => {
    document.title = `${naoLidas ? `(${naoLidas}) ` : ''}Estágio Supervisionado — FACSI`;
  }, [naoLidas]);

  return (
    <NotificacoesContext.Provider value={{ lista, naoLidas, versao, abrir, marcarTodas }}>
      {children}
    </NotificacoesContext.Provider>
  );
}

export const useNotificacoes = () => useContext(NotificacoesContext);
