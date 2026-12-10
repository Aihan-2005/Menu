'use client';
import { useRef, useState } from 'react';
import { useResource } from '@/hooks/useResource';
import { ordersAPI } from '@/lib/api/ordersAPI';
import { messageOf } from '@/lib/api';
import { nextStatus, orderLabels } from '@/lib/menuRules';
import type { OrderStatus } from '@/types';
import { Panel, ErrorBanner, buttonClass, secondaryClass, price, Notice } from '@/components/phase1/ui';
export default function OrdersPanel() {
  const orders = useResource(ordersAPI.getAll, [], 10000);
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function advance(id: string, status: OrderStatus) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError('');
    try {
      const updated = await ordersAPI.updateStatus(id, status);
      orders.replace(old => updated.status === 'closed' ? old.filter(o => o._id !== id) : old.map(o => o._id === id ? updated : o));
    } catch (e) { setError(messageOf(e)); }
    finally { await orders.reload(); lock.current = false; setBusy(false); }
  }
  return <Panel title="سفارش‌های باز">
    <div className="mb-3 flex justify-between items-center"><p className="text-sm text-stone-500">به‌روزرسانی خودکار هر ۱۰ ثانیه</p><button className={secondaryClass} onClick={() => void orders.reload()}>بروزرسانی</button></div>
    <ErrorBanner message={error || orders.error}/>
    {orders.loading ? <Notice>در حال دریافت سفارش‌ها…</Notice> : !orders.data.length && !orders.error ? <Notice>سفارش بازی وجود ندارد.</Notice> : <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {orders.data.map(o => { const next = nextStatus[o.status]; return <article key={o._id} className="rounded-xl border p-4 space-y-2">
        <div className="flex justify-between gap-2"><strong>میز {o.tableNumber}</strong><span className="rounded-lg bg-stone-100 px-2 py-1 text-sm">{orderLabels[o.status]}</span></div>
        <p className="text-xs text-stone-500">{new Date(o.createdAt).toLocaleString('fa-IR')} · {o._id.slice(-6)}</p>
        {o.items.map((i, index) => <p key={`${i.productId}-${index}`} className="flex justify-between gap-2 text-sm"><span className="min-w-0 break-words">{i.productName} × {i.quantity}</span><span className="shrink-0">{price(i.subtotal)}</span></p>)}
        {o.notes && <p className="text-sm break-words">توضیحات: {o.notes}</p>}
        <strong className="block border-t pt-2">{price(o.totalAmount)}</strong>
        {next && <button className={buttonClass} disabled={busy} onClick={() => void advance(o._id, next)}>تغییر به {orderLabels[next]}</button>}
      </article>; })}
    </div>}
  </Panel>;
}
