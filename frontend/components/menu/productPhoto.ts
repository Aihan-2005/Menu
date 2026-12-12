import type { Product } from '@/types';

export function productPhoto(product: Product, enabled: boolean) {
  const src = product.imageUrl;
  return enabled && src && (src.startsWith('https://') || src.startsWith('/api/public/')) ? src : null;
}
