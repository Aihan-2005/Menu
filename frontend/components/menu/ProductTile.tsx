'use client';

import { Plus } from 'lucide-react';
import { useState, type CSSProperties } from 'react';
import { price } from '@/components/phase1/ui';
import { MAX_QUANTITY } from '@/lib/menuRules';
import type { Product } from '@/types';

export default function ProductTile({ product, count, canAdd, onAdd, classic, standalone, showImage, accent }: {
  product: Product;
  count: number;
  canAdd: boolean;
  onAdd: () => void;
  classic: boolean;
  standalone: boolean;
  showImage: boolean;
  accent: CSSProperties;
}) {
  const [broken, setBroken] = useState<string | null>(null);
  const image = product.imageUrl;
  const Heading = standalone ? 'h2' : 'h3';
  return (
    <article className={`flex min-w-0 flex-col overflow-hidden rounded-[1.5rem] border border-[#e5d9ca] bg-[#fffdf9] text-stone-900 shadow-[0_3px_12px_#3220150a] transition-shadow hover:shadow-md ${classic ? 'sm:flex-row' : ''}`}>
      {showImage && (image?.startsWith('https://') || image?.startsWith('/api/public/')) && broken !== image && (
        <img src={image} alt={product.name} loading="lazy" decoding="async" referrerPolicy="no-referrer"
          onError={() => setBroken(image)} className={`aspect-[16/9] w-full shrink-0 object-cover ${classic ? 'sm:aspect-square sm:w-36' : 'sm:aspect-[4/3]'}`} />
      )}
      <div className="flex min-w-0 flex-1 flex-col p-4 sm:p-5">
        <Heading className="break-words text-[1.125rem] font-extrabold leading-snug sm:text-xl">{product.name}</Heading>
        <p className="mb-4 mt-1.5 flex-1 whitespace-pre-wrap break-words text-sm leading-7 text-stone-700">{product.description}</p>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eee6d9] pt-3">
          <strong className="text-base font-extrabold tabular-nums text-[#302218] sm:text-lg">{price(product.price)}</strong>
          <button type="button" aria-label={`افزودن ${product.name}`} disabled={!canAdd || !product.isAvailable || count >= MAX_QUANTITY}
            onClick={onAdd} style={accent} className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[#e3eee6] px-3 text-sm font-bold text-[#24483a] hover:bg-[#d1e4d7] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#24483a] disabled:opacity-40">
            <Plus aria-hidden="true" className="size-4" /> افزودن {count > 0 && <span className="rounded-full bg-white px-2 text-stone-900">{count.toLocaleString('fa-IR')}</span>}
          </button>
        </div>
      </div>
    </article>
  );
}
