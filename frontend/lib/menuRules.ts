import type { OrderDraftItem, Product } from '@/types';
export const MAX_LINES = 30;
export const MAX_QUANTITY = 20;
export const categories: Record<Product['category'], string> = { drinks: 'نوشیدنی', cakes: 'کیک', tea: 'چای', food: 'غذا', desserts: 'دسر' };
export const menuCategoryOrder = ['food', 'drinks', 'tea', 'cakes', 'desserts'] as const;

export function isMenuCategory(value: string): value is Product['category'] {
  return Object.prototype.hasOwnProperty.call(categories, value);
}

export const orderLabels = { pending: 'جدید', preparing: 'در حال آماده‌سازی', served: 'تحویل شده', closed: 'بسته' } as const;
export const nextStatus = { pending: 'preparing', preparing: 'served', served: 'closed', closed: null } as const;
export function changeCart(cart: Record<string, number>, id: string, delta: number): Record<string, number> {
  const count = Math.max(0, Math.min(MAX_QUANTITY, (cart[id] ?? 0) + delta));
  if (!cart[id] && count && Object.keys(cart).length >= MAX_LINES) return cart;
  const next = { ...cart };
  if (count) next[id] = count; else delete next[id];
  return next;
}
export interface PendingOrder { key: string; items: OrderDraftItem[]; }
export function parsePending(raw: string | null): PendingOrder | null {
  try {
    const p = JSON.parse(raw ?? 'null') as PendingOrder | null;
    if (!p || typeof p.key !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(p.key) || !Array.isArray(p.items) || !p.items.length || p.items.length > MAX_LINES) return null;
    if (!p.items.every(i => i && typeof i.productId === 'string' && /^[a-f0-9]{24}$/i.test(i.productId) && Number.isInteger(i.quantity) && i.quantity >= 1 && i.quantity <= MAX_QUANTITY)) return null;
    if (new Set(p.items.map(i => i.productId.toLowerCase())).size !== p.items.length) return null;
    return p;
  } catch { return null; }
}
export function newRequestKey(): string {
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
  const s = Array.from(b, n => n.toString(16).padStart(2, '0')).join('');
  return `${s.slice(0,8)}-${s.slice(8,12)}-${s.slice(12,16)}-${s.slice(16,20)}-${s.slice(20)}`;
}
export function safeBrandColor(color?: string) {
  const hex = color && /^#[0-9a-f]{6}$/i.test(color) ? color : '#79543c';
  const [r,g,b] = [1,3,5].map(i => parseInt(hex.slice(i,i+2),16)/255).map(v => v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4);
  const luminance = .2126*r + .7152*g + .0722*b;
  return { backgroundColor: hex, color: luminance > .179 ? '#000000' : '#ffffff' };
}
export const storage = {
  get(key: string) { try { return sessionStorage.getItem(key); } catch { return null; } },
  set(key: string, value: string) { try { sessionStorage.setItem(key, value); return true; } catch { return false; } },
  remove(key: string) { try { sessionStorage.removeItem(key); } catch { /* unavailable */ } },
};
