'use client';

import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import type { Veiculo } from '@/types/database.types';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';

export function VehicleSearch({ onSelect }: { onSelect: (veiculo: Veiculo) => void }) {
  const supabase = createClient();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Veiculo[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const term = query.trim().toUpperCase();
    if (term.length < 2) {
      setResults([]);
      return;
    }

    setLoading(true);
    const timeout = setTimeout(async () => {
      const { data, error } = await supabase
        .from('veiculos')
        .select('*')
        .ilike('placa', `%${term}%`)
        .order('placa')
        .limit(10);

      if (!error) setResults(data ?? []);
      setLoading(false);
    }, 250);

    return () => clearTimeout(timeout);
  }, [query, supabase]);

  return (
    <div>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar placa (ex: ABC1D23)"
          className="pl-10 text-base"
          autoFocus
        />
      </div>

      {loading && <p className="mt-2 text-sm text-slate-400">Buscando...</p>}

      {results.length > 0 && (
        <ul className="mt-2 divide-y divide-slate-100 overflow-hidden rounded-lg border border-slate-200 bg-white">
          {results.map((v) => (
            <li key={v.placa}>
              <button
                type="button"
                onClick={() => onSelect(v)}
                className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-slate-50"
              >
                <div>
                  <p className="font-semibold text-slate-900">{v.placa}</p>
                  <p className="text-xs text-slate-500">
                    {v.modelo ?? 'Modelo não informado'} · {v.operacao}
                  </p>
                </div>
                <Badge status={v.status_atual} />
              </button>
            </li>
          ))}
        </ul>
      )}

      {!loading && query.trim().length >= 2 && results.length === 0 && (
        <p className="mt-2 text-sm text-slate-400">Nenhum veículo encontrado para &quot;{query}&quot;.</p>
      )}
    </div>
  );
}
