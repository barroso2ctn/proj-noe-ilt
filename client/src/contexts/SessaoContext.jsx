import { createContext, useContext, useEffect, useState } from 'react';
import { api, matriculaSalva } from '../services/api';

const SessaoContext = createContext(null);

export function SessaoProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [carregando, setCarregando] = useState(() => Boolean(matriculaSalva.ler()));

  // Ao abrir ou recarregar a página, confere com a API se a sessão salva ainda vale
  useEffect(() => {
    if (!matriculaSalva.ler()) return;
    api.auth.eu()
      .then(setUsuario)
      .catch((erro) => { if (erro.status === 401) matriculaSalva.limpar(); })
      .finally(() => setCarregando(false));
  }, []);

  async function entrar(matricula) {
    const dados = await api.auth.login(matricula);
    matriculaSalva.salvar(dados.matricula);
    setUsuario(dados);
  }

  function sair() {
    matriculaSalva.limpar();
    setUsuario(null);
  }

  return (
    <SessaoContext.Provider value={{ usuario, carregando, entrar, sair }}>
      {children}
    </SessaoContext.Provider>
  );
}

export const useSessao = () => useContext(SessaoContext);
