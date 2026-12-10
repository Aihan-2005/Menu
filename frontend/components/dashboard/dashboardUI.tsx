import type { ReactNode } from 'react';
import { orderLabels } from '@/lib/menuRules';
import type { OrderStatus, Table } from '@/types';

export const number = (value: number) => value.toLocaleString('fa-IR');
export const dashboardAction = 'inline-flex min-h-11 items-center justify-center rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm font-bold text-stone-800 hover:bg-stone-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800 disabled:cursor-not-allowed disabled:opacity-45';
export const dashboardPrimary = 'inline-flex min-h-11 items-center justify-center rounded-xl bg-[#16473a] px-4 py-2 text-sm font-bold text-white hover:bg-[#205e4e] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800 disabled:cursor-not-allowed disabled:opacity-45';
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

export function Metric({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0 rounded-2xl border border-[#dedfd7] bg-[#fffefa] px-3 py-3 sm:px-5 sm:py-4">
      <dt className="text-sm font-medium text-stone-600">{label}</dt>
      <dd className="mt-1 break-words text-lg font-extrabold tabular-nums text-[#16473a] sm:text-2xl">{children}</dd>
    </div>
  );
}

export const tableStatuses = {
  ready: { label: 'آمادهٔ شروع', tone: 'bg-stone-200 text-stone-800' },
  open: { label: 'نشست باز', tone: 'bg-emerald-100 text-emerald-950' },
  disabled: { label: 'غیرفعال', tone: 'bg-rose-100 text-rose-950' },
} as const;

export function tableStatus(table: Table, now: number): keyof typeof tableStatuses {
  if (!table.isActive) return 'disabled';
  return table.sessionExpiresAt && Date.parse(table.sessionExpiresAt) > now ? 'open' : 'ready';
}
