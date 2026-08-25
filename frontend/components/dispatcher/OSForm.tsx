'use client';

import { useState } from 'react';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import type { TipoManutencao, Veiculo } from '@/types/database.types';
import { Button } from '@/components/ui/Button';
import { Input, Label, Select, Textarea } from '@/components/ui/Input';
import { FileUpload, type PendingFile } from '@/components/dispatcher/FileUpload';

const TIPOS_MANUTENCAO: TipoManutencao[] = ['Preventiva', 'Corretiva', 'Sinistro', 'Pneu', 'Outro'];
const CATEGORIAS = ['Mecânica', 'Elétrica', 'Funilaria', 'Pneu', 'Documentação', 'Outro'];

export function OSForm({ veiculo, onBack, onSuccess }: { veiculo: Veiculo; onBack: () => void; onSuccess: () => void }) {
  const supabase = createClient();

  const [nomeDispatcher, setNomeDispatcher] = useState('');
  const [tipoManutencao, setTipoManutencao] = useState<TipoManutencao>('Corretiva');
  const [categoriaProblema, setCategoriaProblema] = useState(CATEGORIAS[0]);
  const [descricao, setDescricao] = useState('');
  const [base, setBase] = useState('');
  const [oficina, setOficina] = useState('');
  const [kmAtual, setKmAtual] = useState('');
  const [previsaoSaida, setPrevisaoSaida] = useState('');
  const [aptoOperacao, setAptoOperacao] = useState(false);
  const [files, setFiles] = useState<PendingFile[]>([]);

  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  function addFiles(fileList: FileList) {
    const next = Array.from(fileList).map((file) => ({
      file,
      previewUrl: URL.createObjectURL(file),
    }));
    setFiles((prev) => [...prev, ...next]);
  }

  function removeFile(index: number) {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!nomeDispatcher.trim()) {
      setError('Informe seu nome.');
      return;
    }

    setSubmitting(true);
    setUploading(files.length > 0);

    try {
      const urlsArquivos: string[] = [];

      for (const f of files) {
        const ext = f.file.name.split('.').pop();
        const path = `${veiculo.placa}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from('avarias-os')
          .upload(path, f.file, { cacheControl: '3600', upsert: false });

        if (uploadError) throw uploadError;
        urlsArquivos.push(path);
      }

      setUploading(false);

      const { error: insertError } = await supabase.from('ordens_servico').insert({
        placa: veiculo.placa,
        nome_dispatcher: nomeDispatcher.trim(),
        tipo_manutencao: tipoManutencao,
        categoria_problema: categoriaProblema,
        descricao: descricao.trim() || null,
        base: base.trim() || null,
        oficina: oficina.trim() || null,
        km_atual: kmAtual ? Number(kmAtual) : null,
        previsao_saida: previsaoSaida || null,
        apto_operacao: aptoOperacao,
        urls_arquivos: urlsArquivos,
        status_os: 'Aberta',
      });

      if (insertError) throw insertError;

      setSuccess(true);
      setTimeout(onSuccess, 1200);
    } catch (err) {
      console.error(err);
      setError('Não foi possível salvar a OS. Tente novamente.');
    } finally {
      setSubmitting(false);
      setUploading(false);
    }
  }

  if (success) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
        <CheckCircle2 className="text-emerald-500" size={48} />
        <p className="text-lg font-semibold text-slate-900">OS aberta com sucesso!</p>
        <p className="text-sm text-slate-500">Placa {veiculo.placa}</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 pb-24">
      <button type="button" onClick={onBack} className="flex items-center gap-1 text-sm font-medium text-slate-500">
        <ArrowLeft size={16} /> Trocar veículo
      </button>

      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <p className="text-xs uppercase tracking-wide text-slate-400">Veículo selecionado</p>
        <p className="text-lg font-bold text-slate-900">{veiculo.placa}</p>
        <p className="text-sm text-slate-500">
          {veiculo.modelo ?? '—'} · {veiculo.operacao}
        </p>
      </div>

      <div>
        <Label htmlFor="nomeDispatcher">Seu nome</Label>
        <Input id="nomeDispatcher" required value={nomeDispatcher} onChange={(e) => setNomeDispatcher(e.target.value)} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="tipoManutencao">Tipo</Label>
          <Select id="tipoManutencao" value={tipoManutencao} onChange={(e) => setTipoManutencao(e.target.value as TipoManutencao)}>
            {TIPOS_MANUTENCAO.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="categoria">Categoria</Label>
          <Select id="categoria" value={categoriaProblema} onChange={(e) => setCategoriaProblema(e.target.value)}>
            {CATEGORIAS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div>
        <Label htmlFor="descricao">Descrição da avaria / problema</Label>
        <Textarea id="descricao" rows={4} value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder="Descreva o ocorrido..." />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="kmAtual">Hodômetro (km)</Label>
          <Input id="kmAtual" type="number" inputMode="numeric" value={kmAtual} onChange={(e) => setKmAtual(e.target.value)} />
        </div>
        <div>
          <Label htmlFor="base">Base</Label>
          <Input id="base" value={base} onChange={(e) => setBase(e.target.value)} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="oficina">Oficina</Label>
          <Input id="oficina" value={oficina} onChange={(e) => setOficina(e.target.value)} />
        </div>
        <div>
          <Label htmlFor="previsaoSaida">Previsão de saída</Label>
          <Input id="previsaoSaida" type="date" value={previsaoSaida} onChange={(e) => setPrevisaoSaida(e.target.value)} />
        </div>
      </div>

      <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white p-3">
        <input
          type="checkbox"
          checked={aptoOperacao}
          onChange={(e) => setAptoOperacao(e.target.checked)}
          className="h-4 w-4 rounded border-slate-300 text-brand-600"
        />
        <span className="text-sm text-slate-700">Veículo apto para operação</span>
      </label>

      <div>
        <Label>Fotos / vídeos</Label>
        <FileUpload files={files} onAdd={addFiles} onRemove={removeFile} uploading={uploading} />
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="fixed inset-x-0 bottom-0 border-t border-slate-200 bg-white p-4">
        <Button type="submit" isLoading={submitting} className="w-full">
          Abrir OS
        </Button>
      </div>
    </form>
  );
}
