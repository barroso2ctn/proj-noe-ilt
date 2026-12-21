// Moldura das telas de fora do sistema (login e cadastro):
// painel verde com a explicação à esquerda, formulário à direita. No celular fica só o formulário.
export default function TelaAcesso({ titulo, texto, itens, numerado = false, children }) {
  return (
    <div className="flex flex-1 items-center justify-center py-2">
      <div className="grid w-full max-w-md overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl shadow-gray-900/5 lg:max-w-5xl lg:grid-cols-[1fr_1.1fr]">
        <aside className="relative hidden flex-col justify-between gap-12 overflow-hidden bg-gradient-to-br from-emerald-700 to-emerald-950 p-10 text-white lg:flex">
          <div aria-hidden="true" className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/5" />
          <div aria-hidden="true" className="absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-white/5" />

          <div className="relative">
            <span className="inline-block rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-emerald-100">FACSI • Unifesspa</span>
            <h2 className="mt-6 text-3xl font-bold leading-tight">{titulo}</h2>
            <p className="mt-3 text-sm leading-relaxed text-emerald-100/90">{texto}</p>
          </div>

          <ol className="relative space-y-5">
            {itens.map((item, i) => (
              <li key={item.titulo} className="flex items-start gap-3.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-sm font-bold ring-1 ring-inset ring-white/15">
                  {numerado ? i + 1 : '✓'}
                </span>
                <span>
                  <span className="block text-sm font-semibold">{item.titulo}</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-emerald-100/75">{item.texto}</span>
                </span>
              </li>
            ))}
          </ol>
        </aside>

        <div className="flex flex-col justify-center p-7 sm:p-10 lg:min-h-[35rem] lg:px-14">
          <div className="mx-auto w-full max-w-sm">{children}</div>
        </div>
      </div>
    </div>
  );
}
