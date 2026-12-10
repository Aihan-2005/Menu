'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { categories } from '@/lib/menuRules';
import { inputClass, price } from '@/components/phase1/ui';
import type { Product } from '@/types';
import MenuDialog from './MenuDialog';

const categoryTerms: Record<Product['category'], string[]> = {
  food: ['غذا', 'ناهار', 'شام', 'خوراک'],
  drinks: ['نوشیدنی', 'قهوه', 'اسپرسو', 'آبمیوه'],
  cakes: ['کیک'],
  tea: ['چای', 'دمنوش'],
  desserts: ['دسر', 'بستنی', 'شیرینی'],
};
const prompts = ['چی پیشنهاد می‌کنی؟', 'ارزان‌ترین گزینه چیست؟', 'چه نوشیدنی‌هایی دارید؟'];
const normalize = (text: string) => text.toLowerCase().replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[‌\s]+/g, ' ').trim();

function replyTo(question: string, products: Product[], previous: string): string {
  const available = products.filter(product => product.isAvailable);
  const query = normalize(question);
  if (!available.length) return 'در حال حاضر محصولی برای پیشنهاد در منو موجود نیست.';
  if (/حساسیت|آلرژی|آلرژن/.test(query)) return 'برای اطمینان از مواد اولیه و حساسیت غذایی، لطفاً از کارکنان مجموعه سؤال کنید.';

  const directMatches = available.filter(product => {
    const name = normalize(product.name);
    return name && query.includes(name);
  });
  const selectedCategories = Object.keys(categories).filter(category =>
    categoryTerms[category as Product['category']].some(term => query.includes(term)),
  );
  const words = query.match(/[\p{L}\p{N}]+/gu) ?? [];
  const related = available.filter(product => {
    const name = normalize(product.name);
    return words.some(word => word.length > 2 && name.includes(word));
  });
  const matches = directMatches.length ? directMatches
    : selectedCategories.length ? available.filter(product => selectedCategories.includes(product.category))
    : related;
  const cheapest = /ارزان|اقتصادی|کمترین/.test(query);
  const recommendation = /پیشنهاد|معرفی|چی بخورم|چی سفارش|چی دارید|منو|همه/.test(query);
  if (!matches.length && selectedCategories.length) return 'در این دسته فعلاً محصولی در منو موجود نیست.';
  if (!matches.length && !cheapest && !recommendation) {
    if (/قیمت|چند|مواد|توضیح/.test(query) && previous) {
      const earlier = available.filter(product => normalize(previous).includes(normalize(product.name)));
      if (earlier.length === 1) return formatProduct(earlier[0], true);
    }
    if (/^سلام[!؟. ]*$/.test(query)) return 'سلام! اسم یک خوراکی یا دسته را بفرستید تا قیمت و گزینه‌های موجود را بگویم.';
    return 'محصولی با این عبارت پیدا نکردم. اسم یک خوراکی یا دستهٔ منو را بفرستید، یا از من پیشنهاد بخواهید.';
  }
  const options = matches.length ? matches : available;
  const items = cheapest ? [...options].sort((a, b) => a.price - b.price).slice(0, 1) : options.slice(0, 4);
  return items.map(product => formatProduct(product, items.length === 1)).join('\n');
}

function formatProduct(product: Product, showDescription: boolean) {
  const label = `${product.name} · ${price(product.price)}`;
  return showDescription && product.description ? `${label}\n${product.description}` : label;
}

interface Message { text: string; from: 'customer' | 'assistant' }

export default function MenuChat({ open, onClose, products }: {
  open: boolean;
  onClose: () => void;
  products: Product[];
}) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) end.current?.scrollIntoView({ block: 'nearest' });
  }, [open, messages]);

  function send(text: string) {
    const question = text.trim();
    if (!question) return;
    setMessages(history => [
      ...history,
      { from: 'customer', text: question },
      { from: 'assistant', text: replyTo(question, products, history.at(-1)?.text ?? '') },
    ]);
    setDraft('');
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    send(draft);
  }

  if (!open) return null;
  return (
    <MenuDialog title="دستیار منو" side="left" onClose={onClose}>
      <div role="log" aria-label="گفت‌وگو با دستیار منو" className="min-h-36 space-y-3 overflow-y-auto overscroll-contain px-5 py-4">
        <p className="rounded-2xl bg-stone-100 p-3 text-sm leading-7 text-stone-700">سلام! دربارهٔ قیمت‌ها و خوراکی‌های موجود بپرسید تا از همین منو راهنمایی‌تان کنم.</p>
        {messages.map((message, index) => (
          <p key={index} className={`w-fit max-w-[90%] whitespace-pre-wrap break-words rounded-2xl px-4 py-2 text-sm leading-7 ${message.from === 'customer' ? 'mr-auto bg-stone-900 text-white' : 'bg-stone-100 text-stone-800'}`}>
            {message.text}
          </p>
        ))}
        <div ref={end} />
      </div>
      {!messages.length && (
        <div className="flex flex-wrap gap-2 px-5 pb-3">
          {prompts.map(prompt => <button key={prompt} type="button" onClick={() => send(prompt)} className="rounded-full border border-stone-300 px-3 py-2 text-xs hover:bg-stone-100">{prompt}</button>)}
        </div>
      )}
      <form onSubmit={submit} className="flex shrink-0 gap-2 border-t border-stone-200 p-4">
        <input aria-label="پیام شما" placeholder="پیام شما…" value={draft} maxLength={300} onChange={event => setDraft(event.target.value)} className={`${inputClass} min-w-0`} />
        <button disabled={!draft.trim()} className="rounded-xl bg-stone-900 px-4 text-sm text-white disabled:opacity-40">ارسال</button>
      </form>
    </MenuDialog>
  );
}
