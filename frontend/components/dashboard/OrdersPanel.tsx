'use client';

import { Bell, CookingPot, Check, ClipboardList } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useResource } from '@/hooks/useResource';
import { ordersAPI } from '@/lib/api/ordersAPI';
import { messageOf } from '@/lib/api';
import { nextStatus, orderLabels } from '@/lib/menuRules';
import type { Order, OrderStatus } from '@/types';
import { ErrorBanner, Notice, price } from '@/components/phase1/ui';
import { dashboardAction, dashboardPrimary, localDate, Metric, number, OrderBadge } from './dashboardUI';

const activeStatuses = ['pending', 'preparing', 'served'] as const;
const statusIcons = { pending: Bell, preparing: CookingPot, served: Check };
const loadClosed = () => ordersAPI.getAll('closed');

function OrderList({ orders, busyId, advance }: {
  orders: Order[];
  busyId?: string | null;
  advance?: (id: string, status: OrderStatus) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {orders.map(order => {
        const next = nextStatus[order.status];
        return (
          <article key={order._id} className="flex min-w-0 flex-col gap-3 rounded-2xl border border-[#dedfd7] bg-white p-4 shadow-sm sm:p-5">
            <header className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-lg font-extrabold">{order.tableNumber === null ? 'تحویل از پیشخوان' : `میز ${number(order.tableNumber)}`}</h3>
                <p className="mt-1 text-xs text-stone-600">{localDate.format(new Date(order.createdAt))} · <bdi>{order._id.slice(-6)}</bdi></p>
              </div>
              <div className="flex flex-wrap items-center gap-2">{order.reservationId && <span className="rounded-full bg-violet-100 px-2 py-1 text-xs text-violet-900">رزرو <bdi>{order.reservationId.slice(-6)}</bdi></span>}<OrderBadge status={order.status} /></div>
            </header>
            <ul className="flex-1 divide-y divide-stone-100 border-y border-stone-100">
              {order.items.map((item, index) => (
                <li key={`${item.productId}-${index}`} className="flex flex-wrap justify-between gap-x-3 gap-y-1 py-2 text-sm">
                  <span className="min-w-0 break-words">{item.productName} × {number(item.quantity)}</span>
                  <span className="shrink-0">{price(item.subtotal)}</span>
                </li>
              ))}
            </ul>
            {order.notes && <p className="break-words rounded-lg bg-stone-100 p-2 text-sm">توضیحات: {order.notes}</p>}
            <footer className="flex flex-wrap items-center justify-between gap-2">
              <strong>{price(order.totalAmount)}</strong>
              {next && advance && (
                <button className={dashboardPrimary} disabled={!!busyId} onClick={() => advance(order._id, next)}>
                  {busyId === order._id ? 'در حال ثبت…' : `تغییر به ${orderLabels[next]}`}
                </button>
              )}
            </footer>
          </article>
        );
      })}
    </div>
  );
}

function OrderHistory() {
  const orders = useResource(loadClosed, [], 15000);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-stone-600">آخرین سفارش‌های بسته‌شده</p>
        <button className={dashboardAction} onClick={() => void orders.reload()}>به‌روزرسانی</button>
      </div>
      <ErrorBanner message={orders.error} />
      {orders.loading ? <Notice>در حال دریافت سفارش‌های بسته‌شده…</Notice>
        : orders.data.length > 0 ? <OrderList orders={orders.data} />
        : !orders.error && <Notice>سفارش بسته‌شده‌ای وجود ندارد.</Notice>}
    </div>
  );
}

export default function OrdersPanel({ canManage, active, onOpenCountChange }: {
  canManage: boolean;
  active: boolean;
  onOpenCountChange: (count: number) => void;
}) {
  const orders = useResource(ordersAPI.getAll, [], 5000);
  const wasActive = useRef(active);
  const openCount = orders.data.length;
  useEffect(() => { onOpenCountChange(openCount); }, [onOpenCountChange, openCount]);
  useEffect(() => {
    if (active && !wasActive.current) void orders.reload();
    wasActive.current = active;
  }, [active, orders.reload]);
  const lock = useRef(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<'all' | OrderStatus>('all');

  async function advance(id: string, status: OrderStatus) {
    if (!canManage || lock.current) return;
    lock.current = true;
    setBusyId(id);
    setError('');
    try {
      const updated = await ordersAPI.updateStatus(id, status);
      orders.replace(old => updated.status === 'closed' ? old.filter(order => order._id !== id) : old.map(order => order._id === id ? updated : order));
    } catch (error) {
      setError(messageOf(error));
    } finally {
      await orders.reload();
      lock.current = false;
      setBusyId(null);
    }
  }

  const visible = filter === 'all' ? orders.data : orders.data.filter(order => order.status === filter);
  return (
    <section aria-labelledby="orders-title" className="space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="orders-title" className="text-2xl font-black sm:text-3xl">وضعیت سفارش‌ها</h2>
          <p className="mt-1 text-sm text-stone-600">سفارش‌های باز هر ۵ ثانیه به‌روز می‌شوند</p>
        </div>
        {filter !== 'closed' && <button className={dashboardAction} onClick={() => void orders.reload()}>به‌روزرسانی</button>}
      </header>
      <dl className="grid grid-cols-3 gap-2">
        {activeStatuses.map(status => {
          const Icon = statusIcons[status];
          return <Metric key={status} label={orderLabels[status]} icon={<Icon />}>{orders.loading || (orders.error && !orders.data.length) ? '—' : number(orders.data.filter(order => order.status === status).length)}</Metric>;
        })}
      </dl>
      <div className="flex flex-wrap gap-2" aria-label="فیلتر وضعیت سفارش">
        {(['all', ...activeStatuses, 'closed'] as const).map(status => (
          <button key={status} type="button" aria-pressed={status === filter}
            className={status === filter ? dashboardPrimary : dashboardAction} onClick={() => setFilter(status)}>
            {status === 'all' ? 'همهٔ سفارش‌های باز' : status === 'closed' ? 'بایگانی' : orderLabels[status]}
          </button>
        ))}
      </div>
      <ErrorBanner message={error || orders.error} />
      {filter === 'closed' ? <OrderHistory />
        : orders.loading ? <Notice>در حال دریافت سفارش‌ها…</Notice>
        : visible.length > 0 ? <OrderList orders={visible} advance={canManage ? (id, status) => void advance(id, status) : undefined} busyId={busyId} />
        : !orders.error && <div role="status" className="grid justify-items-center gap-2 rounded-2xl border border-dashed border-[#d8d7ca] bg-white/70 p-8 text-center">
          <ClipboardList aria-hidden="true" className="size-7 text-[#517462]" />
          <p className="font-bold">{filter === 'all' ? 'سفارش بازی وجود ندارد.' : 'سفارشی در این وضعیت وجود ندارد.'}</p>
        </div>}
    </section>
  );
}
