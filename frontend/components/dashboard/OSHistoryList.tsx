import { Paperclip } from 'lucide-react';
import type { OrdemServico } from '@/types/database.types';
import { Badge } from '@/components/ui/Badge';
import { formatDate, formatDateTime } from '@/lib/utils';

export function OSHistoryList({
  ordens,
  fileUrls,
}: {
  ordens: OrdemServico[];
  fileUrls: Record<string, string>;
}) {
  if (ordens.length === 0) {
    return <p className="text-sm text-slate-400">Nenhuma ordem de serviço registrada para este veículo.</p>;
  }

  return (
    <div className="space-y-3">
      {ordens.map((os) => (
        <div key={os.id} className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Badge status={os.status_os} />
              <span className="text-sm font-medium text-slate-700">{os.tipo_manutencao ?? 'Não classificado'}</span>
              {os.categoria_problema && <span className="text-xs text-slate-400">· {os.categoria_problema}</span>}
            </div>
            <span className="text-xs text-slate-400">{formatDateTime(os.created_at)}</span>
          </div>

          {os.descricao && <p className="mb-2 text-sm text-slate-600">{os.descricao}</p>}

          <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-slate-500 sm:grid-cols-4">
            <span>Dispatcher: {os.nome_dispatcher}</span>
            <span>Base: {os.base ?? '—'}</span>
            <span>Oficina: {os.oficina ?? '—'}</span>
            <span>KM: {os.km_atual ?? '—'}</span>
            <span>Previsão saída: {formatDate(os.previsao_saida)}</span>
            <span>Apto operação: {os.apto_operacao ? 'Sim' : 'Não'}</span>
          </div>

          {os.urls_arquivos.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {os.urls_arquivos.map((path) => (
                <a
                  key={path}
                  href={fileUrls[path] ?? '#'}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-200"
                >
                  <Paperclip size={12} />
                  Anexo
                </a>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
