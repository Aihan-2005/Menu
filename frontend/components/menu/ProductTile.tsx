'use client';
import { useState } from 'react';
import type { Product } from '@/types';
import { MAX_QUANTITY } from '@/lib/menuRules';
import { price, secondaryClass } from '@/components/phase1/ui';
export default function ProductTile({product:p,count,canOrder,maxReached,onChange,classic}:{product:Product;count:number;canOrder:boolean;maxReached:boolean;onChange:(n:number)=>void;classic:boolean}){
 const [broken,setBroken]=useState<string|null>(null);
 return <article className={`rounded-2xl bg-white p-4 shadow-sm ${classic?'sm:flex sm:gap-4':''}`}>
  {p.imageUrl?.startsWith('https://')&&broken!==p.imageUrl&&<img src={p.imageUrl} alt={p.name} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={()=>setBroken(p.imageUrl??'')} className={`rounded-xl object-cover mb-3 ${classic?'w-full h-40 sm:w-40 sm:mb-0':'w-full h-44'}`}/>}
  <div className="flex-1 min-w-0"><h3 className="font-bold break-words">{p.name}</h3><p className="my-2 text-sm text-stone-600 whitespace-pre-wrap break-words">{p.description}</p><div className="flex flex-wrap justify-between gap-2 items-center"><strong>{price(p.price)}</strong><div className="flex items-center gap-2"><button className={secondaryClass} aria-label={`کم کردن ${p.name}`} disabled={!canOrder||!count} onClick={()=>onChange(-1)}>−</button><span aria-live="polite">{count}</span><button className={secondaryClass} aria-label={`افزودن ${p.name}`} disabled={!canOrder||maxReached||count>=MAX_QUANTITY||!p.isAvailable} onClick={()=>onChange(1)}>+</button></div></div></div>
 </article>;
}
