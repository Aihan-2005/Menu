'use client';

import type { CSSProperties } from 'react';
import { ShoppingBag } from 'lucide-react';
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
        {pending && <Notice>نتیجه ارسال قبلی قطعی نیست. همان سفارش را دوباره بررسی کنید.</Notice>}
        {unavailable && !pending && <ErrorBanner message="محصول ناموجود را از سبد حذف کنید." />}
        {items.length > 0 && sessionMessage && <Notice>{sessionMessage}</Notice>}
        <ErrorBanner message={error} />
      </div>
      {items.length > 0 && (
        <footer className="shrink-0 space-y-3 border-t border-stone-200 p-5">
          {!pending && <p className="flex justify-between gap-2"><span>جمع برآوردی</span><strong>{price(total)}</strong></p>}
          <button type="button" className={`${buttonClass} min-h-12 w-full rounded-full`} style={accent} disabled={!canSubmit} onClick={onSubmit}>
            {busy ? 'در حال ارسال…' : pending ? 'پیگیری / ارسال مجدد همان سفارش' : 'تأیید نهایی سفارش'}
          </button>
        </footer>
      )}
    </MenuDialog>
  );
}
