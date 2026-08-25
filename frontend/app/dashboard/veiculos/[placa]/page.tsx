import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import type { OrdemServico, Pneu, Veiculo } from '@/types/database.types';
import { Badge } from '@/components/ui/Badge';
import { formatDateTime } from '@/lib/utils';
import { OSHistoryList } from '@/components/dashboard/OSHistoryList';
import { TireHistoryTable } from '@/components/dashboard/TireHistoryTable';

export const dynamic = 'force-dynamic';

export default async function VehicleHistoryPage({ params }: { params: { placa: string } }) {
  const placa = decodeURIComponent(params.placa).toUpperCase();
  const supabase = createClient();

  const [{ data: veiculo }, { data: ordens }, { data: pneus }] = await Promise.all([
    supabase.from('veiculos').select('*').eq('placa', placa).maybeSingle(),
    supabase
      .from('ordens_servico')
      .select('*')
      .eq('placa', placa)
      .order('created_at', { ascending: false }),
    supabase.from('pneus').select('*').eq('placa', placa).order('medido_em', { ascending: false }),
  ]);

  if (!veiculo) notFound();

  const os = (ordens ?? []) as OrdemServico[];
  const allPaths = os.flatMap((o) => o.urls_arquivos);
  const fileUrls: Record<string, string> = {};

  if (allPaths.length > 0) {
    const { data: signed } = await supabase.storage.from('avarias-os').createSignedUrls(allPaths, 60 * 60);
    signed?.forEach((s) => {
      if (s.signedUrl && s.path) fileUrls[s.path] = s.signedUrl;
    });
  }

  return (
    <div className="space-y-6">
      <Link href="/dashboard" className="flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
        <ArrowLeft size={16} /> Voltar para a frota
      </Link>

      <VeiculoInfoCard veiculo={veiculo as Veiculo} />

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
          Histórico de manutenção ({os.length})
        </h2>
        <OSHistoryList ordens={os} fileUrls={fileUrls} />
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Pneus</h2>
        <TireHistoryTable pneus={(pneus ?? []) as Pneu[]} />
      </section>
    </div>
  );
}

function VeiculoInfoCard({ veiculo }: { veiculo: Veiculo }) {
  const fields: Array<[string, string | number | null]> = [
    ['Operação', veiculo.operacao],
    ['SVC', veiculo.svc],
    ['Marca / Modelo', [veiculo.marca, veiculo.modelo].filter(Boolean).join(' ') || null],
    ['Categoria', veiculo.categoria_veiculo],
    ['Tipo', veiculo.tipo_proprio_locado],
    ['Locadora', veiculo.locadora],
    ['Combustível', [veiculo.eletrico_combustao, veiculo.tipo_combustivel].filter(Boolean).join(' · ') || null],
    ['Chassi', veiculo.chassi],
    ['Renavam', veiculo.renavam],
    ['Ano', veiculo.ano],
    ['Seguro', veiculo.seguros],
    ['Preventiva/Corretiva', veiculo.preventiva_corretiva],
    ['Última comunicação', formatDateTime(veiculo.data_ultimo_bip)],
  ];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{veiculo.placa}</h1>
          <p className="text-sm text-slate-500">{veiculo.fixa_propria ?? '—'}</p>
        </div>
        <Badge status={veiculo.status_atual} className="text-sm" />
      </div>

      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3 lg:grid-cols-4">
        {fields.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs uppercase tracking-wide text-slate-400">{label}</dt>
            <dd className="text-sm font-medium text-slate-800">{value ?? '—'}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
