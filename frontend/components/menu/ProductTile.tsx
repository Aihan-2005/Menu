'use client';

import { useState } from 'react';
import { price } from '@/components/phase1/ui';
import { MAX_QUANTITY } from '@/lib/menuRules';
import type { Product } from '@/types';

export default function ProductTile({ product, count, canAdd, onAdd, classic }: {
  product: Product;
  count: number;
  canAdd: boolean;
  onAdd: () => void;
  classic: boolean;
}) {
  const [broken, setBroken] = useState<string | null>(null);
  const image = product.imageUrl;
  return (
    <article className={`flex min-w-0 flex-col overflow-hidden rounded-3xl border border-[#e7dfd2] bg-white shadow-sm ${classic ? 'sm:flex-row' : ''}`}>
      {image?.startsWith('https://') && broken !== image && (
        <img src={image} alt={product.name} loading="lazy" decoding="async" referrerPolicy="no-referrer"
          onError={() => setBroken(image)} className={`h-44 w-full shrink-0 object-cover ${classic ? 'sm:h-auto sm:w-36' : ''}`} />
      )}
      <div className="flex min-w-0 flex-1 flex-col p-5">
        <h3 className="break-words text-lg font-extrabold">{product.name}</h3>
        <p className="mb-4 mt-2 flex-1 whitespace-pre-wrap break-words text-sm leading-6 text-stone-600">{product.description}</p>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-4">
          <strong className="text-sm">{price(product.price)}</strong>
          <button type="button" aria-label={`افزودن ${product.name}`} disabled={!canAdd || !product.isAvailable || count >= MAX_QUANTITY}
            onClick={onAdd} className="inline-flex min-h-10 items-center gap-2 rounded-full bg-[#e8f0e9] px-3 text-sm font-bold text-[#24483a] hover:bg-[#d6e5d8] disabled:opacity-40">
            <span aria-hidden="true">+</span> افزودن {count > 0 && <span className="rounded-full bg-white px-2">{count.toLocaleString('fa-IR')}</span>}
          </button>
        </div>
      </div>
    </article>
  );
}
