'use client';

import { useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, FileUp, Loader2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { parseCasasBahiaCsv, type CasasBahiaRow } from '@/lib/csv';
import { Button } from '@/components/ui/Button';
import type { Veiculo } from '@/types/database.types';

interface RowResult extends CasasBahiaRow {
  ok: boolean;
  message?: string;
}

export function CasasBahiaUpload() {
  const supabase = createClient();
  const inputRef = useRef<HTMLInputElement>(null);

  const [parsing, setParsing] = useState(false);
  const [rows, setRows] = useState<CasasBahiaRow[]>([]);
  const [parseErrors, setParseErrors] = useState<string[]>([]);
  const [applying, setApplying] = useState(false);
  const [results, setResults] = useState<RowResult[] | null>(null);

  async function handleFile(file: File) {
    setParsing(true);
    setResults(null);
    const { rows, errors } = await parseCasasBahiaCsv(file);
    setRows(rows);
    setParseErrors(errors);
    setParsing(false);
  }

  async function handleApply() {
    setApplying(true);
    const out: RowResult[] = [];

    for (const row of rows) {
      const update: Partial<Veiculo> = {};
      if (row.status_atual) update.status_atual = row.status_atual as Veiculo['status_atual'];
      if (row.svc) update.svc = row.svc;
      if (row.data_ultimo_bip) update.data_ultimo_bip = row.data_ultimo_bip;

      if (Object.keys(update).length === 0) {
        out.push({ ...row, ok: false, message: 'Nenhum campo para atualizar' });
        continue;
      }

      const { error, count } = await supabase
        .from('veiculos')
        .update(update, { count: 'exact' })
        .eq('placa', row.placa)
        .eq('operacao', 'Casas Bahia');

      if (error) {
        out.push({ ...row, ok: false, message: error.message });
      } else if (!count) {
        out.push({ ...row, ok: false, message: 'Placa não encontrada na operação Casas Bahia' });
      } else {
        out.push({ ...row, ok: true });
      }
    }

    setResults(out);
    setApplying(false);
  }

  const successCount = results?.filter((r) => r.ok).length ?? 0;
  const failCount = results ? results.length - successCount : 0;

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <input
          ref={inputRef}
          type="file"
          accept=".csv"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFile(file);
            e.target.value = '';
          }}
        />

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={parsing}
          className="flex w-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-slate-600 hover:border-brand-400 hover:bg-brand-50"
        >
          {parsing ? <Loader2 className="animate-spin" /> : <FileUp size={28} />}
          <span className="text-sm font-medium">
            {parsing ? 'Processando arquivo...' : 'Selecione o CSV exportado da Casas Bahia'}
          </span>
          <span className="text-xs text-slate-400">
            Colunas esperadas: placa, status_atual, svc, data_ultimo_bip
          </span>
        </button>
      </div>

      {parseErrors.length > 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <p className="mb-1 flex items-center gap-1 font-medium">
            <AlertCircle size={16} /> Avisos ao ler o arquivo
          </p>
          <ul className="list-inside list-disc">
            {parseErrors.slice(0, 10).map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
        </div>
      )}

      {rows.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm text-slate-600">
              <strong>{rows.length}</strong> registros prontos para atualização em massa.
            </p>
            <Button onClick={handleApply} isLoading={applying}>
              Aplicar atualização
            </Button>
          </div>

          <div className="max-h-80 overflow-auto rounded-lg border border-slate-100">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2">Placa</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">SVC</th>
                  <th className="px-3 py-2">Último bip</th>
                  {results && <th className="px-3 py-2">Resultado</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((r, idx) => {
                  const result = results?.[idx];
                  return (
                    <tr key={`${r.placa}-${idx}`}>
                      <td className="px-3 py-2 font-medium text-slate-800">{r.placa}</td>
                      <td className="px-3 py-2 text-slate-600">{r.status_atual ?? '—'}</td>
                      <td className="px-3 py-2 text-slate-600">{r.svc ?? '—'}</td>
                      <td className="px-3 py-2 text-slate-600">{r.data_ultimo_bip ?? '—'}</td>
                      {results && (
                        <td className="px-3 py-2">
                          {result?.ok ? (
                            <span className="flex items-center gap-1 text-emerald-600">
                              <CheckCircle2 size={14} /> OK
                            </span>
                          ) : (
                            <span className="flex items-center gap-1 text-red-600">
                              <AlertCircle size={14} /> {result?.message}
                            </span>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {results && (
            <p className="mt-3 text-sm text-slate-600">
              {successCount} atualizados com sucesso · {failCount} com erro.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
