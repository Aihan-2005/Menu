'use client';

import type { CSSProperties } from 'react';
import { Plus, ShoppingBag } from 'lucide-react';
import { MAX_LINES } from '@/lib/menuRules';
import type { OrderDraftItem, Product } from '@/types';
import { buttonClass, ErrorBanner, Notice, price } from '@/components/phase1/ui';
import MenuDialog from './MenuDialog';
import QuantityControl from './QuantityControl';

export default function MenuCart({
  items, products, total, pending, busy, canSubmit, canEdit, unavailable, error, sessionMessage, tableNumber, counter, accent, onChange, onClose, onSubmit,
}: {
  items: OrderDraftItem[];
  products: Product[];
  total: number;
  pending: boolean;
  busy: boolean;
  canSubmit: boolean;
  canEdit: boolean;
  unavailable: boolean;
  error: string;
  sessionMessage: string;
  tableNumber: number | null;
  counter: boolean;
  accent: CSSProperties;
  onChange: (id: string, delta: number) => void;
  onClose: () => void;
  onSubmit: () => void;
}) {
  const chosen = new Set(items.map(item => item.productId));
  const categories = new Set(products.filter(product => chosen.has(product._id)).map(product => product.category));
  const suggestion = canEdit && items.length > 0 && items.length < MAX_LINES && !unavailable
    ? products.find(product => product.isAvailable && !chosen.has(product._id) && !categories.has(product.category))
    : undefined;

  return (
    <MenuDialog title="سفارش‌های شما" side="right" onClose={onClose}>
      <div className="space-y-3 overflow-y-auto overscroll-contain p-5">
        {counter && <p className="rounded-xl bg-[#edf4ed] px-3 py-2 text-sm font-bold text-[#204c39]">تحویل از پیشخوان · شمارهٔ سفارش را بعد از ثبت نشان دهید.</p>}
        {tableNumber !== null && <p className="rounded-xl bg-[#edf4ed] px-3 py-2 text-sm font-bold text-[#204c39]">سفارش برای میز {tableNumber.toLocaleString('fa-IR')}</p>}
        {!items.length && (
          <div className="grid justify-items-center gap-3 rounded-2xl border border-dashed border-[#e4d9c9] p-6 text-center">
            <ShoppingBag aria-hidden="true" className="size-7 text-[#5d6f60]" />
            <p className="text-sm font-bold">هنوز محصولی انتخاب نکرده‌اید.</p>
            <button type="button" className="min-h-11 rounded-full px-4 text-sm font-bold" style={accent} onClick={onClose}>بازگشت به منو</button>
          </div>
        )}
        {items.map(({ productId, quantity }) => {
          const product = products.find(item => item._id === productId);
          const name = product?.name ?? 'محصول حذف‌شده';
          return (
            <article key={productId} className="rounded-2xl border border-stone-200 bg-white p-3">
              <h3 className="break-words font-bold">{name}</h3>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm text-stone-700">{product?.isAvailable ? price(product.price * quantity) : 'ناموجود'}</span>
                <QuantityControl name={name} count={quantity} canAdd={canEdit && !!product?.isAvailable}
                  canRemove={canEdit} onChange={delta => onChange(productId, delta)} accent={accent} />
              </div>
              {canEdit && <button type="button" className="mt-2 text-sm text-red-800 underline" onClick={() => onChange(productId, -quantity)}>حذف</button>}
            </article>
          );
        })}
        {suggestion && (
          <section className="space-y-2 rounded-2xl border border-[#e8d8c0] bg-[#fff5e6] p-3 text-[#3d2b1c]">
            <h3 className="text-sm font-black">کنار سفارش شما</h3>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0"><strong className="break-words text-sm">{suggestion.name}</strong><p className="text-xs">{price(suggestion.price)}</p></div>
              <button type="button" aria-label={`افزودن پیشنهاد ${suggestion.name}`}
                className="inline-flex min-h-11 items-center gap-1 rounded-full border border-[#dcc2a3] bg-white px-3 text-xs font-bold hover:bg-[#f7ebd8]"
                onClick={() => onChange(suggestion._id, 1)}><Plus aria-hidden="true" className="size-4" /> افزودن</button>
            </div>
          </section>
        )}
        {pending && <Notice>نتیجه ارسال قبلی قطعی نیست. همان سفارش را دوباره بررسی کنید.</Notice>}
        {unavailable && !pending && <ErrorBanner message="محصول ناموجود را از سبد حذف کنید." />}
        {items.length > 0 && sessionMessage && <Notice>{sessionMessage}</Notice>}
        <ErrorBanner message={error} />
      </div>
      {items.length > 0 && (
        <footer className="shrink-0 space-y-3 border-t border-[#e8d8c0] bg-[#fffdf8] p-4 sm:p-5">
          {!pending && <p className="flex justify-between gap-2"><span className="text-sm font-bold">جمع سفارش</span><strong className="text-lg">{price(total)}</strong></p>}
          <button type="button" className={`${buttonClass} min-h-12 w-full rounded-full`} style={accent} disabled={!canSubmit} onClick={onSubmit}>
            {busy ? 'در حال ارسال…' : pending ? 'پیگیری / ارسال مجدد همان سفارش' : 'تأیید نهایی سفارش'}
          </button>
        </footer>
      )}
    </MenuDialog>
  );
}
