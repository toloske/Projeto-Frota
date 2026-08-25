'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import type { VeiculoDashboard } from '@/types/database.types';
import { Badge } from '@/components/ui/Badge';
import { formatDate } from '@/lib/utils';
import { FleetFilters, type FiltersState } from '@/components/dashboard/FleetFilters';

const EMPTY_FILTERS: FiltersState = {
  busca: '',
  status: '',
  operacao: '',
  locadora: '',
  diasSemBipar: '',
};

export function FleetTable() {
  const supabase = createClient();
  const [veiculos, setVeiculos] = useState<VeiculoDashboard[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<FiltersState>(EMPTY_FILTERS);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const { data, error } = await supabase
        .from('vw_veiculos_dashboard')
        .select('*')
        .order('placa');

      if (!error) setVeiculos((data as VeiculoDashboard[]) ?? []);
      setLoading(false);
    }
    load();
  }, [supabase]);

  const locadoras = useMemo(
    () => Array.from(new Set(veiculos.map((v) => v.locadora).filter((l): l is string => !!l))).sort(),
    [veiculos]
  );

  const statusOptions = useMemo(
    () => Array.from(new Set(veiculos.map((v) => v.status_atual).filter((s): s is string => !!s))).sort(),
    [veiculos]
  );

  const filtered = useMemo(() => {
    const busca = filters.busca.trim().toLowerCase();
    return veiculos.filter((v) => {
      if (busca) {
        const haystack = `${v.placa} ${v.modelo ?? ''} ${v.svc ?? ''}`.toLowerCase();
        if (!haystack.includes(busca)) return false;
      }
      if (filters.status && v.status_atual !== filters.status) return false;
      if (filters.operacao && v.operacao !== filters.operacao) return false;
      if (filters.locadora && v.locadora !== filters.locadora) return false;
      if (filters.diasSemBipar) {
        const min = Number(filters.diasSemBipar);
        if (!v.dias_sem_bipar || v.dias_sem_bipar < min) return false;
      }
      return true;
    });
  }, [veiculos, filters]);

  return (
    <div className="space-y-4">
      <FleetFilters filters={filters} onChange={setFilters} locadoras={locadoras} statusOptions={statusOptions} />

      <div className="flex items-center justify-between text-sm text-slate-500">
        <span>
          {filtered.length} de {veiculos.length} veículos
        </span>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Placa</th>
              <th className="px-4 py-3">Operação</th>
              <th className="px-4 py-3">Modelo</th>
              <th className="px-4 py-3">Locadora</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Último status OS</th>
              <th className="px-4 py-3">Dias sem bipar</th>
              <th className="px-4 py-3">Última comunicação</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading && (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                  Carregando frota...
                </td>
              </tr>
            )}

            {!loading && filtered.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                  Nenhum veículo encontrado com os filtros atuais.
                </td>
              </tr>
            )}

            {filtered.map((v) => (
              <tr key={v.placa} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-semibold text-slate-900">
                  <Link href={`/dashboard/veiculos/${v.placa}`} className="hover:underline">
                    {v.placa}
                  </Link>
                </td>
                <td className="px-4 py-3 text-slate-600">{v.operacao}</td>
                <td className="px-4 py-3 text-slate-600">{v.modelo ?? '—'}</td>
                <td className="px-4 py-3 text-slate-600">{v.locadora ?? '—'}</td>
                <td className="px-4 py-3">
                  <Badge status={v.status_atual} />
                </td>
                <td className="px-4 py-3">
                  <Badge status={v.ultimo_status_os} />
                </td>
                <td className="px-4 py-3">
                  <span
                    className={
                      v.dias_sem_bipar && v.dias_sem_bipar > 7
                        ? 'flex items-center gap-1 font-medium text-red-600'
                        : 'text-slate-600'
                    }
                  >
                    {v.dias_sem_bipar && v.dias_sem_bipar > 7 && <AlertTriangle size={14} />}
                    {v.dias_sem_bipar ?? '—'}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-600">{formatDate(v.data_ultimo_bip)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
