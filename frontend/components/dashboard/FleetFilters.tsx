'use client';

import { Select, Input } from '@/components/ui/Input';

export interface FiltersState {
  busca: string;
  status: string;
  operacao: string;
  locadora: string;
  diasSemBipar: string;
}

export const STATUS_OPTIONS = ['Operando', 'Manutenção', 'Parado', 'Baixado', 'Sinistro', 'Indisponível'];
export const OPERACAO_OPTIONS = ['Mercado Livre', 'Casas Bahia'];
export const DIAS_SEM_BIPAR_OPTIONS = [
  { label: 'Qualquer período', value: '' },
  { label: 'Mais de 1 dia', value: '1' },
  { label: 'Mais de 3 dias', value: '3' },
  { label: 'Mais de 7 dias', value: '7' },
  { label: 'Mais de 15 dias', value: '15' },
];

export function FleetFilters({
  filters,
  onChange,
  locadoras,
}: {
  filters: FiltersState;
  onChange: (next: FiltersState) => void;
  locadoras: string[];
}) {
  function set<K extends keyof FiltersState>(key: K, value: FiltersState[K]) {
    onChange({ ...filters, [key]: value });
  }

  return (
    <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
      <Input
        placeholder="Buscar placa, modelo ou SVC..."
        value={filters.busca}
        onChange={(e) => set('busca', e.target.value)}
        className="lg:col-span-2"
      />

      <Select value={filters.status} onChange={(e) => set('status', e.target.value)}>
        <option value="">Todos os status</option>
        {STATUS_OPTIONS.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </Select>

      <Select value={filters.operacao} onChange={(e) => set('operacao', e.target.value)}>
        <option value="">Todas as operações</option>
        {OPERACAO_OPTIONS.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </Select>

      <Select value={filters.locadora} onChange={(e) => set('locadora', e.target.value)}>
        <option value="">Todas as locadoras</option>
        {locadoras.map((l) => (
          <option key={l} value={l}>
            {l}
          </option>
        ))}
      </Select>

      <Select value={filters.diasSemBipar} onChange={(e) => set('diasSemBipar', e.target.value)}>
        {DIAS_SEM_BIPAR_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </Select>
    </div>
  );
}
