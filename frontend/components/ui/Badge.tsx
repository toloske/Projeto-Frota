import { cn, statusColor } from '@/lib/utils';

export function Badge({ status, className }: { status: string | null | undefined; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium',
        statusColor(status),
        className
      )}
    >
      {status ?? '—'}
    </span>
  );
}
