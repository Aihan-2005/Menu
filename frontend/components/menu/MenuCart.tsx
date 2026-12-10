'use client';

import type { OrderDraftItem, Product } from '@/types';
import { MAX_QUANTITY } from '@/lib/menuRules';
import { buttonClass, ErrorBanner, Notice, price } from '@/components/phase1/ui';
import MenuDialog from './MenuDialog';

export default function MenuCart({
  items, products, total, pending, busy, canSubmit, canEdit, unavailable, error, sessionMessage, onChange, onClose, onSubmit,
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
  onChange: (id: string, delta: number) => void;
  onClose: () => void;
  onSubmit: () => void;
}) {
  return (
    <MenuDialog title="سفارش‌های شما" side="right" onClose={onClose}>
      <div className="space-y-3 overflow-y-auto overscroll-contain p-5">
        {!items.length && <Notice>هنوز محصولی انتخاب نکرده‌اید.</Notice>}
        {items.map(({ productId, quantity }) => {
          const product = products.find(item => item._id === productId);
          const name = product?.name ?? 'محصول حذف‌شده';
          return (
            <article key={productId} className="rounded-2xl border border-stone-200 bg-white p-3">
              <h3 className="break-words font-bold">{name}</h3>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm text-stone-700">{product?.isAvailable ? price(product.price * quantity) : 'ناموجود'}</span>
                <div className="flex items-center gap-2">
                  <button type="button" className="size-10 rounded-full bg-stone-100 text-lg disabled:opacity-40" aria-label={`کم کردن ${name}`} disabled={!canEdit} onClick={() => onChange(productId, -1)}>−</button>
                  <span aria-live="polite" className="min-w-5 text-center font-medium">{quantity.toLocaleString('fa-IR')}</span>
                  <button type="button" className="size-10 rounded-full bg-stone-100 text-lg disabled:opacity-40" aria-label={`افزودن ${name}`} disabled={!canEdit || !product?.isAvailable || quantity >= MAX_QUANTITY} onClick={() => onChange(productId, 1)}>+</button>
                </div>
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
          <button type="button" className={`${buttonClass} w-full rounded-full`} disabled={!canSubmit} onClick={onSubmit}>
            {busy ? 'در حال ارسال…' : pending ? 'پیگیری / ارسال مجدد همان سفارش' : 'تأیید نهایی سفارش'}
          </button>
        </footer>
      )}
    </MenuDialog>
  );
}
