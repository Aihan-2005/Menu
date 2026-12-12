'use client';

import { useState } from 'react';
import { ArrowUpLeft } from 'lucide-react';
import { price } from '@/components/phase1/ui';
import type { Product } from '@/types';
import { productPhoto } from './productPhoto';
import { menuIcons } from './menuIcons';

function Highlight({ product, onSelect }: { product: Product; onSelect: () => void }) {
  const [broken, setBroken] = useState(false);
  const photo = productPhoto(product, true);
  const Icon = menuIcons[product.category];
  return (
    <button type="button" aria-label={`مشاهدهٔ پیشنهاد ${product.name}`} aria-haspopup="dialog" onClick={onSelect}
      className="group relative flex min-w-0 overflow-hidden rounded-2xl border border-[#dfcdb9] bg-[#fffaf1] p-1.5 text-right text-[#35281e] transition hover:border-[#a87852] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 sm:flex-col sm:p-0">
      <span className="relative grid size-[4.5rem] shrink-0 place-items-center overflow-hidden rounded-xl bg-[#eee0ce] sm:aspect-[5/3] sm:h-auto sm:w-full sm:rounded-none">
        {photo && !broken ? <img src={photo} alt="" loading="lazy" referrerPolicy="no-referrer"
          onError={() => setBroken(true)} className="size-full object-cover motion-safe:transition-transform motion-safe:group-hover:scale-105" />
          : <Icon aria-hidden="true" className="size-6 text-[#694d32]" />}
      </span>
      <span className="flex min-w-0 flex-1 items-center justify-between gap-1.5 px-2 py-1.5 sm:w-full sm:px-3 sm:py-3">
        <span className="min-w-0">
          <strong className="block break-words text-sm font-black leading-6">{product.name}</strong>
          <span className="block text-xs font-semibold text-[#6d4e37]">{price(product.price)}</span>
        </span>
        <ArrowUpLeft aria-hidden="true" className="size-4 shrink-0 text-[#6d4e37]" />
      </span>
    </button>
  );
}

export default function MenuHighlights({ products, onSelect }: { products: Product[]; onSelect: (id: string) => void }) {
  const photos = products.filter(product => product.isAvailable && productPhoto(product, true));
  const selected: Product[] = [];
  for (const product of photos) {
    if (selected.length === 3) break;
    if (!selected.some(item => item.category === product.category)) selected.push(product);
  }
  if (selected.length < 2) return null;

  return (
    <section aria-labelledby="menu-highlights" className="space-y-3 rounded-[1.5rem] border border-[#ead7be] bg-[#f7ebd9] p-3 text-[#35281e] sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="menu-highlights" className="text-lg font-black sm:text-xl">پیشنهادهای منو</h2>
        <a href="#menu-items" className="rounded-lg px-2 py-2 text-xs font-bold text-[#67472e] underline underline-offset-4 sm:text-sm">مشاهدهٔ همه</a>
      </div>
      <div className={`grid items-stretch gap-2 sm:gap-3 ${selected.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
        {selected.map(product => <Highlight key={product._id} product={product} onSelect={() => onSelect(product._id)} />)}
      </div>
    </section>
  );
}
