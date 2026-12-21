import { Navigate, Outlet } from 'react-router';
import { useSessao } from '../contexts/SessaoContext';
import { inicioPorPapel } from './rotas';

export default function RotaProtegida({ papel }) {
  const { usuario, carregando } = useSessao();

  if (carregando) return <p className="p-8 text-sm text-gray-500">Carregando...</p>;
  if (!usuario) return <Navigate to="/login" replace />;
  if (usuario.papel !== papel) return <Navigate to={inicioPorPapel[usuario.papel]} replace />;
  return <Outlet />;
}
