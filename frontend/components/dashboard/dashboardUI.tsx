import type { ReactNode } from 'react';
import { orderLabels } from '@/lib/menuRules';
import type { OrderStatus, Table } from '@/types';

export const number = (value: number) => value.toLocaleString('fa-IR');
export const dashboardAction = 'inline-flex min-h-11 items-center justify-center rounded-xl border border-[#dddcd2] bg-white px-3 py-2 text-sm font-bold text-stone-800 hover:bg-stone-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800 disabled:cursor-not-allowed disabled:opacity-45';
export const dashboardPrimary = 'inline-flex min-h-11 items-center justify-center rounded-xl bg-[#204c39] px-4 py-2 text-sm font-bold text-white hover:bg-[#205e4e] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800 disabled:cursor-not-allowed disabled:opacity-45';
export const localDate = new Intl.DateTimeFormat('fa-IR', { timeZone: 'Asia/Tehran', dateStyle: 'medium', timeStyle: 'short' });
export const shortDate = new Intl.DateTimeFormat('fa-IR', { timeZone: 'Asia/Tehran', month: 'short', day: 'numeric' });

export const orderTones: Record<OrderStatus, string> = {
  pending: 'bg-amber-100 text-amber-950',
  preparing: 'bg-sky-100 text-sky-950',
  served: 'bg-emerald-100 text-emerald-950',
  closed: 'bg-stone-200 text-stone-800',
};

export function Badge({ className, children }: { className: string; children: ReactNode }) {
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${className}`}>{children}</span>;
}

export function OrderBadge({ status }: { status: OrderStatus }) {
  return <Badge className={orderTones[status]}>{orderLabels[status]}</Badge>;
}

export function Metric({ label, children, icon }: { label: string; children: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col rounded-2xl border border-[#e6e0d5] bg-white px-3 py-3 shadow-sm sm:px-5 sm:py-4">
      <dt className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-stone-700 sm:text-sm">{icon && <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-lg bg-[#edf2e9] text-[#204c39] [&>svg]:size-4 sm:size-8">{icon}</span>}{label}</dt>
      <dd className="mt-auto break-words pt-2 text-lg font-extrabold tabular-nums text-[#16473a] sm:text-2xl">{children}</dd>
    </div>
  );
}

export const tableStatuses = {
  ready: { label: 'آمادهٔ شروع', tone: 'bg-stone-200 text-stone-800' },
  open: { label: 'در حال استفاده', tone: 'bg-emerald-100 text-emerald-950' },
  disabled: { label: 'غیرفعال', tone: 'bg-rose-100 text-rose-950' },
} as const;

export function tableStatus(table: Table): keyof typeof tableStatuses {
  if (!table.isActive) return 'disabled';
  return table.reservationId || table.sessionExpiresAt ? 'open' : 'ready';
}
