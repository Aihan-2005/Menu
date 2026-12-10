'use client';

import { Minus, Plus } from 'lucide-react';
import type { CSSProperties } from 'react';
import { MAX_QUANTITY } from '@/lib/menuRules';

export default function QuantityControl({ name, count, canAdd, canRemove, onChange, accent }: {
  name: string;
  count: number;
  canAdd: boolean;
  canRemove: boolean;
  onChange: (delta: number) => void;
  accent?: CSSProperties;
}) {
  const target = 'grid size-11 shrink-0 place-items-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-35';
  return count === 0 ? (
    <button type="button" aria-label={`افزودن ${name}`} disabled={!canAdd} style={accent}
      onClick={() => onChange(1)}
      className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[#24483a] px-3 text-sm font-bold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-40">
      <Plus aria-hidden="true" className="size-4" /> افزودن
    </button>
  ) : (
    <div className="flex shrink-0 items-center gap-1 rounded-full border border-[#e4dbce] bg-white p-0.5">
      <button type="button" className={`${target} bg-[#24483a] text-white`} style={accent} aria-label={`افزودن ${name}`}
        disabled={!canAdd || count >= MAX_QUANTITY} onClick={() => onChange(1)}><Plus aria-hidden="true" className="size-4" /></button>
      <span aria-live="polite" className="min-w-5 text-center text-sm font-extrabold tabular-nums">{count.toLocaleString('fa-IR')}</span>
      <button type="button" className={`${target} bg-[#f5f0e8] text-stone-900`} aria-label={`کم کردن ${name}`}
        disabled={!canRemove} onClick={() => onChange(-1)}><Minus aria-hidden="true" className="size-4" /></button>
    </div>
  );
}
