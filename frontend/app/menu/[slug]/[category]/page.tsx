import { notFound } from 'next/navigation';
import { isMenuCategory } from '@/lib/menuRules';

export default function CategoryPage({ params }: { params: { category: string } }) {
  if (!isMenuCategory(params.category)) notFound();
  return null;
}
