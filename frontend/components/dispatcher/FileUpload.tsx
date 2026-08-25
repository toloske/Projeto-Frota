'use client';

import { useRef } from 'react';
import { Camera, Loader2, Video, X } from 'lucide-react';

export interface PendingFile {
  file: File;
  previewUrl: string;
}

export function FileUpload({
  files,
  onAdd,
  onRemove,
  uploading,
}: {
  files: PendingFile[];
  onAdd: (files: FileList) => void;
  onRemove: (index: number) => void;
  uploading: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*,video/*"
        multiple
        capture="environment"
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) onAdd(e.target.files);
          e.target.value = '';
        }}
      />

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={uploading}
        className="flex w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-sm font-medium text-slate-600 hover:border-brand-400 hover:bg-brand-50 disabled:opacity-60"
      >
        {uploading ? <Loader2 className="animate-spin" size={18} /> : <Camera size={18} />}
        {uploading ? 'Enviando...' : 'Adicionar fotos ou vídeos'}
      </button>

      {files.length > 0 && (
        <div className="mt-3 grid grid-cols-3 gap-2">
          {files.map((f, idx) => (
            <div key={idx} className="relative aspect-square overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
              {f.file.type.startsWith('video') ? (
                <div className="flex h-full w-full items-center justify-center bg-slate-800 text-white">
                  <Video size={20} />
                </div>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={f.previewUrl} alt="" className="h-full w-full object-cover" />
              )}
              <button
                type="button"
                onClick={() => onRemove(idx)}
                className="absolute right-1 top-1 rounded-full bg-black/60 p-1 text-white"
                aria-label="Remover arquivo"
              >
                <X size={12} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
