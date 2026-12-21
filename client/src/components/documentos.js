// Como cada status de documento aparece na tela
export const STATUS = {
  pendente:             { texto: 'Pendente de envio',       selo: 'bg-gray-100 text-gray-600',        borda: 'border-gray-200',    etapas: 0 },
  aguardando_empresa:   { texto: 'Aguardando empresa',      selo: 'bg-amber-100 text-amber-800',      borda: 'border-gray-200',    etapas: 1 },
  aguardando_professor: { texto: 'Aguardando professor',    selo: 'bg-amber-100 text-amber-800',      borda: 'border-amber-300',   etapas: 2 },
  devolvido:            { texto: 'Devolvido para correção', selo: 'bg-rose-100 text-rose-800',        borda: 'border-rose-200',    etapas: 0 },
  aprovado:             { texto: 'Concluído ✓',             selo: 'bg-emerald-100 text-emerald-800',  borda: 'border-emerald-200', etapas: 3 },
};
