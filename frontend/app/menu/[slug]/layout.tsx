import { vazirmatn } from '@/fonts/vazirmatn';
import type { ReactNode } from 'react';
import MenuSession from './MenuSession';

export default function MenuLayout({ children, params }: {
  children: ReactNode;
  params: { slug: string };
}) {
  return (
    <div className={vazirmatn.className}>
      <MenuSession slug={params.slug} />
      {children}
    </div>
  );
}
