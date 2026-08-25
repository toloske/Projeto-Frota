import { CasasBahiaUpload } from '@/components/dashboard/CasasBahiaUpload';

export default function CasasBahiaPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Atualização em massa - Casas Bahia</h1>
        <p className="text-sm text-slate-500">
          Faça upload do CSV exportado da plataforma Casas Bahia para atualizar status, SVC e última
          comunicação da frota dessa operação.
        </p>
      </div>
      <CasasBahiaUpload />
    </div>
  );
}
