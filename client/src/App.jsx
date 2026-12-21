import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import Layout from './components/Layout';
import RotaProtegida from './components/RotaProtegida';
import { AvisosProvider } from './contexts/AvisosContext';
import { NotificacoesProvider } from './contexts/NotificacoesContext';
import { SessaoProvider } from './contexts/SessaoContext';
import Cadastro from './pages/Cadastro';
import Login from './pages/Login';
import Orientadores from './pages/admin/Orientadores';
import MeuEstagio from './pages/aluno/MeuEstagio';
import Orientandos from './pages/professor/Orientandos';
import Revisao from './pages/professor/Revisao';

export default function App() {
  return (
    <SessaoProvider>
      <BrowserRouter>
        <AvisosProvider>
        <NotificacoesProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/login" element={<Login />} />
            <Route path="/cadastro" element={<Cadastro />} />

            <Route element={<RotaProtegida papel="professor" />}>
              <Route path="/professor/orientandos" element={<Orientandos />} />
              <Route path="/professor/estagios/:id" element={<Revisao />} />
            </Route>

            <Route element={<RotaProtegida papel="aluno" />}>
              <Route path="/aluno/estagio" element={<MeuEstagio />} />
            </Route>

            <Route element={<RotaProtegida papel="admin" />}>
              <Route path="/admin/orientadores" element={<Orientadores />} />
            </Route>

            <Route path="*" element={<Navigate to="/login" replace />} />
          </Route>
        </Routes>
        </NotificacoesProvider>
        </AvisosProvider>
      </BrowserRouter>
    </SessaoProvider>
  );
}
