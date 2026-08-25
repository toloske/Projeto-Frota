'use client';

import { useState } from 'react';
import { MobileHeader } from '@/components/dispatcher/MobileHeader';
import { VehicleSearch } from '@/components/dispatcher/VehicleSearch';
import { OSForm } from '@/components/dispatcher/OSForm';
import type { Veiculo } from '@/types/database.types';

export default function DispatcherPage() {
  const [veiculo, setVeiculo] = useState<Veiculo | null>(null);
  const [resetKey, setResetKey] = useState(0);

  return (
    <div className="min-h-screen bg-slate-50">
      <MobileHeader title="Abrir OS" />

      <main className="mx-auto max-w-md px-4 py-4">
        {!veiculo ? (
          <>
            <p className="mb-3 text-sm text-slate-500">Busque a placa do veículo para iniciar uma ordem de serviço.</p>
            <VehicleSearch onSelect={setVeiculo} key={resetKey} />
          </>
        ) : (
          <OSForm
            veiculo={veiculo}
            onBack={() => setVeiculo(null)}
            onSuccess={() => {
              setVeiculo(null);
              setResetKey((k) => k + 1);
            }}
          />
        )}
      </main>
    </div>
  );
}
