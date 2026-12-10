'use client';

import { Check, Clock3, RefreshCw } from 'lucide-react';
import { orderLabels } from '@/lib/menuRules';
import { Notice, price } from '@/components/phase1/ui';
import type { Order } from '@/types';
import MenuDialog from './MenuDialog';

const stages = ['pending', 'preparing', 'served'] as const;

export default function OrderTracking({ orders, notice, onClose, onRefresh }: {
  orders: Order[];
  notice: string;
  onClose: () => void;
  onRefresh: () => void;
}) {
  return (
    <MenuDialog title="پیگیری سفارش" side="right" onClose={onClose}>
      <div className="space-y-3 overflow-y-auto overscroll-contain p-4 sm:p-5">
        {notice && <div role="status" className="flex items-center gap-2 rounded-xl bg-emerald-100 p-3 text-sm font-bold text-emerald-950">
          <Check aria-hidden="true" className="size-4" /> {notice}
        </div>}
        {!orders.length && <Notice>برای این نشست سفارشی در دسترس نیست.</Notice>}
        {orders.map(order => {
          const stage = order.status === 'closed' ? stages.length - 1 : stages.indexOf(order.status);
          return (
            <article key={order._id} className="space-y-3 rounded-2xl border border-stone-200 bg-white p-3.5">
              <div className="flex flex-wrap justify-between gap-1.5 text-sm">
                <p>شماره سفارش <bdi className="font-bold">{order._id.slice(-6)}</bdi></p>
                <strong>{price(order.totalAmount)}</strong>
              </div>
              <ol className="grid grid-cols-3 gap-1" aria-label="مراحل سفارش">
                {stages.map((status, index) => (
                  <li key={status} aria-current={order.status === status ? 'step' : undefined}
                    className={`grid justify-items-center gap-1 rounded-lg px-1 py-2 text-center text-[0.65rem] font-bold sm:text-xs ${index <= stage ? 'bg-[#e5efe8] text-[#204c39]' : 'bg-stone-100 text-stone-600'}`}>
                    {index < stage || order.status === 'closed' ? <Check aria-hidden="true" className="size-4" /> : <Clock3 aria-hidden="true" className="size-4" />}
                    {orderLabels[status]}
                  </li>
                ))}
              </ol>
              <p className="text-sm font-bold">وضعیت سفارش · {orderLabels[order.status]}</p>
              <details className="border-t border-stone-100 pt-2 text-sm">
                <summary className="cursor-pointer py-1 font-bold">اقلام سفارش</summary>
                <ul className="mt-2 space-y-1">
                  {order.items.map((item, index) => <li key={`${item.productId}-${index}`} className="break-words">{item.productName} × {item.quantity.toLocaleString('fa-IR')}</li>)}
                </ul>
              </details>
            </article>
          );
        })}
      </div>
      <footer className="border-t border-stone-200 p-3">
        <button type="button" onClick={onRefresh} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#e5efe8] text-sm font-bold text-[#204c39] hover:bg-[#d8e7dc]">
          <RefreshCw aria-hidden="true" className="size-4" /> به‌روزرسانی وضعیت سفارش
        </button>
      </footer>
    </MenuDialog>
  );
}
