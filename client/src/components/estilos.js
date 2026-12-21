// Classes repetidas em várias telas
export const card = 'rounded-lg border border-gray-200 bg-white';

export const botao = 'rounded-md px-4 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50';
export const botaoPrimario = `${botao} bg-emerald-700 text-white hover:bg-emerald-800`;
export const botaoSecundario = `${botao} border border-gray-300 bg-white text-gray-700 hover:bg-gray-50`;
export const botaoPerigo = `${botao} bg-rose-600 text-white hover:bg-rose-700`;

export const campo = (comErro) =>
  `h-11 w-full rounded-md border px-3.5 text-sm outline-none transition focus:ring-2 ${
    comErro
      ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-500/20'
      : 'border-gray-300 bg-white focus:border-emerald-700 focus:ring-emerald-700/20'
  }`;
