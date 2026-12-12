'use client';

import { useState, type CSSProperties } from 'react';
import { price } from '@/components/phase1/ui';
import type { Product } from '@/types';
import { menuIcons } from './menuIcons';
import { productPhoto } from './productPhoto';
import QuantityControl from './QuantityControl';

export default function ProductTile({ product, count, canAdd, canRemove, onChange, onDetails, classic, standalone, showImage, accent }: {
  product: Product;
  count: number;
  canAdd: boolean;
  canRemove: boolean;
  onChange: (delta: number) => void;
  onDetails: () => void;
  classic: boolean;
  standalone: boolean;
  showImage: boolean;
  accent: CSSProperties;
}) {
  const [broken, setBroken] = useState<string | null>(null);
  const image = productPhoto(product, showImage);
  const picture = broken === image ? null : image;
  const Heading = standalone ? 'h2' : 'h3';
  const Icon = menuIcons[product.category];

  return (
    <article className={`relative flex min-w-0 flex-col overflow-hidden rounded-[1.25rem] border bg-[#fffdf9] text-stone-900 shadow-[0_3px_12px_#3220150a] transition-colors ${count > 0 ? 'border-[#8da691] ring-1 ring-[#8da691]/45' : 'border-[#e9dbca]'} ${classic && picture ? 'sm:flex-row-reverse' : ''}`}>
      {picture && (
        <img src={picture} alt={product.name} loading="lazy" decoding="async" referrerPolicy="no-referrer"
          onError={() => setBroken(picture)}
          className={`aspect-square w-[4.75rem] shrink-0 rounded-xl object-cover max-sm:absolute max-sm:left-3 max-sm:top-3 ${classic ? 'sm:m-3 sm:w-32 sm:self-start' : 'sm:aspect-[16/10] sm:w-full sm:rounded-none'}`} />
      )}
      <div className="flex min-w-0 flex-1 flex-col p-3.5 sm:p-5">
        <div className={`flex flex-1 items-start gap-2.5 ${picture ? 'max-sm:min-h-[4.45rem] max-sm:pl-[5.2rem]' : ''}`}>
          {!picture && showImage && Icon && <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#f2eadc] text-[#684a34]"><Icon className="size-4" /></span>}
          <div className="min-w-0">
            <Heading className="break-words text-base font-extrabold leading-snug sm:text-xl">
              <button type="button" aria-label={`جزئیات ${product.name}`} aria-haspopup="dialog" onClick={onDetails}
                className="rounded-sm text-right underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2">
                {product.name}
              </button>
            </Heading>
            <p className="mt-1 line-clamp-3 whitespace-pre-wrap break-words text-xs leading-6 text-stone-700 sm:text-sm sm:leading-7">{product.description}</p>
          </div>
        </div>
        <div className="mt-2.5 flex min-h-12 flex-wrap items-center justify-between gap-1.5 border-t border-[#eee6d9] pt-2.5">
          <strong className="text-sm font-extrabold tabular-nums text-[#302218] sm:text-base">{price(product.price)}</strong>
          <QuantityControl name={product.name} count={count} canAdd={canAdd && product.isAvailable}
            canRemove={canRemove} onChange={onChange} accent={accent} />
        </div>
      </div>
    </article>
  );
}
