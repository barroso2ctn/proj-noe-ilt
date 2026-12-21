export function formatarData(iso) {
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return '';

  const hora = data.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const hoje = new Date();
  const ontem = new Date();
  ontem.setDate(hoje.getDate() - 1);

  if (data.toDateString() === hoje.toDateString()) return `Hoje, ${hora}`;
  if (data.toDateString() === ontem.toDateString()) return `Ontem, ${hora}`;
  return `${data.toLocaleDateString('pt-BR')}, ${hora}`;
}
