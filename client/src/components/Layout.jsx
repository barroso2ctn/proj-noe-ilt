import { Outlet } from 'react-router';
import { useSessao } from '../contexts/SessaoContext';
import Sininho from './Sininho';

const nomePapel = { admin: 'Coordenação', professor: 'Professor Orientador', aluno: 'Discente' };

export default function Layout() {
  const { usuario, sair } = useSessao();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-emerald-700 text-sm font-bold text-white">SI</div>
            <div>
              <span className="block text-sm font-semibold leading-tight">Estágio Supervisionado</span>
              <span className="block text-xs text-gray-500">FACSI • Unifesspa</span>
            </div>
          </div>

          {usuario && (
            <div className="flex items-center gap-4">
              <Sininho />
              <div className="hidden h-6 w-px bg-gray-200 sm:block" />
              <div className="hidden text-right text-xs sm:block">
                <p className="font-semibold">{usuario.nome}</p>
                <p className="text-gray-500">Mat. {usuario.matricula} • {nomePapel[usuario.papel]}</p>
              </div>
              <button onClick={sair} className="rounded-md border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50">
                Sair
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-6 py-8">
        <Outlet />
      </main>

      <footer className="border-t border-gray-200 bg-white">
        <p className="mx-auto max-w-6xl px-6 py-4 text-xs text-gray-500">
          Universidade Federal do Sul e Sudeste do Pará (Unifesspa) — Desenvolvimento Web I
        </p>
      </footer>
    </div>
  );
}
