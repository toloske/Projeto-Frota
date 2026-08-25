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

// Status de OS (vocabulário fixo, definido no schema) têm cor exata.
const STATUS_COLORS: Record<string, string> = {
  Aberta: 'bg-blue-100 text-blue-800',
  'Em andamento': 'bg-amber-100 text-amber-800',
  'Aguardando peça': 'bg-orange-100 text-orange-800',
  Concluída: 'bg-emerald-100 text-emerald-800',
  Cancelada: 'bg-slate-200 text-slate-800',
};

// Status de veículo é texto livre (definido pela operação, ex: "RODANDO",
// "EM MANUTENÇÃO", "DESMOBILIZADO - PERDA TOTAL"), então classificamos por
// palavra-chave em vez de um mapa exato.
const STATUS_KEYWORDS: Array<[string, string]> = [
  ['DESMOBILIZ', 'bg-red-100 text-red-800'],
  ['PERDA TOTAL', 'bg-red-100 text-red-800'],
  ['SINISTRO', 'bg-red-100 text-red-800'],
  ['MANUTEN', 'bg-amber-100 text-amber-800'],
  ['AGUARDANDO', 'bg-orange-100 text-orange-800'],
  ['PENDENTE', 'bg-orange-100 text-orange-800'],
  ['RODANDO', 'bg-emerald-100 text-emerald-800'],
  ['OPERANDO', 'bg-emerald-100 text-emerald-800'],
];

export function statusColor(status: string | null | undefined) {
  if (!status) return 'bg-slate-100 text-slate-700';
  if (STATUS_COLORS[status]) return STATUS_COLORS[status];

  const upper = status.toUpperCase();
  const match = STATUS_KEYWORDS.find(([keyword]) => upper.includes(keyword));
  return match ? match[1] : 'bg-slate-100 text-slate-700';
}
