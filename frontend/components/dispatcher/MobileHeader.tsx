'use client';

import { useRouter } from 'next/navigation';
import { LogOut, Truck } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

export function MobileHeader({ title }: { title: string }) {
  const router = useRouter();
  const supabase = createClient();

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 shadow-sm">
      <div className="flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">
          <Truck size={16} />
        </div>
        <span className="text-sm font-semibold text-slate-900">{title}</span>
      </div>
      <button onClick={handleLogout} className="p-2 text-slate-500 hover:text-slate-800" aria-label="Sair">
        <LogOut size={18} />
      </button>
    </header>
  );
}
