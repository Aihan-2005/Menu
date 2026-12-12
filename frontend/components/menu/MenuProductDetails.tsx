'use client';

import { useState, type CSSProperties } from 'react';
import type { Product } from '@/types';
import { categories } from '@/lib/menuRules';
import { price } from '@/components/phase1/ui';
import MenuDialog from './MenuDialog';
import QuantityControl from './QuantityControl';
import { productPhoto } from './productPhoto';

export default function MenuProductDetails({ product, showImages, quantity, canAdd, canRemove, accent, onChange, onClose }: {
  product: Product;
  showImages: boolean;
  quantity: number;
  canAdd: boolean;
  canRemove: boolean;
  accent: CSSProperties;
  onChange: (delta: number) => void;
  onClose: () => void;
}) {
  const [broken, setBroken] = useState(false);
  const photo = productPhoto(product, showImages);

  return (
    <MenuDialog title={product.name} side="right" onClose={onClose}>
      <div className="overflow-y-auto overscroll-contain">
        {photo && !broken && <img src={photo} alt={product.name} referrerPolicy="no-referrer"
          onError={() => setBroken(true)} className="aspect-[16/10] w-full bg-stone-100 object-cover" />}
        <div className="space-y-2 p-5">
          <p className="text-xs font-bold text-[#735038]">{categories[product.category]}</p>
          <p className="whitespace-pre-wrap break-words text-sm leading-7 text-stone-800">{product.description}</p>
        </div>
      </div>
      <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[#eaddcf] bg-white px-5 py-3">
        <strong className="text-lg">{price(product.price)}</strong>
        <QuantityControl name={product.name} count={quantity} canAdd={canAdd}
          canRemove={canRemove} accent={accent} onChange={onChange} />
      </footer>
    </MenuDialog>
  );
}
