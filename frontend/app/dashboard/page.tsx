import { FleetTable } from '@/components/dashboard/FleetTable';

export default function DashboardPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Painel da Frota</h1>
        <p className="text-sm text-slate-500">Visão geral dos veículos - Mercado Livre e Casas Bahia.</p>
      </div>
      <FleetTable />
    </div>
  );
}
