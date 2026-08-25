import type { Pneu } from '@/types/database.types';
import { Badge } from '@/components/ui/Badge';
import { formatDate } from '@/lib/utils';

export function TireHistoryTable({ pneus }: { pneus: Pneu[] }) {
  if (pneus.length === 0) {
    return <p className="text-sm text-slate-400">Nenhuma medição de pneu registrada para este veículo.</p>;
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th className="px-4 py-3">Posição</th>
            <th className="px-4 py-3">Sulco (mm)</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3">Medido em</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {pneus.map((p) => (
            <tr key={p.id}>
              <td className="px-4 py-3 text-slate-700">{p.posicao}</td>
              <td className="px-4 py-3 text-slate-700">{p.medicao_sulco ?? '—'}</td>
              <td className="px-4 py-3">
                <Badge status={p.status} />
              </td>
              <td className="px-4 py-3 text-slate-500">{formatDate(p.medido_em)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
