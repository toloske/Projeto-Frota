export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ');
}

export function formatDate(value: string | null | undefined) {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('pt-BR');
}

export function formatDateTime(value: string | null | undefined) {
  if (!value) return '—';
  return new Date(value).toLocaleString('pt-BR');
}

export function diasDesde(value: string | null | undefined): number | null {
  if (!value) return null;
  const diffMs = Date.now() - new Date(value).getTime();
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

const STATUS_COLORS: Record<string, string> = {
  Operando: 'bg-emerald-100 text-emerald-800',
  Manutenção: 'bg-amber-100 text-amber-800',
  Parado: 'bg-slate-200 text-slate-800',
  Baixado: 'bg-red-100 text-red-800',
  Sinistro: 'bg-red-100 text-red-800',
  Indisponível: 'bg-slate-200 text-slate-800',
  Aberta: 'bg-blue-100 text-blue-800',
  'Em andamento': 'bg-amber-100 text-amber-800',
  'Aguardando peça': 'bg-orange-100 text-orange-800',
  Concluída: 'bg-emerald-100 text-emerald-800',
  Cancelada: 'bg-slate-200 text-slate-800',
};

export function statusColor(status: string | null | undefined) {
  if (!status) return 'bg-slate-100 text-slate-700';
  return STATUS_COLORS[status] ?? 'bg-slate-100 text-slate-700';
}
