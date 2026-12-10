import localFont from 'next/font/local';
import type { ReactNode } from 'react';
import MenuSession from './MenuSession';

const vazirmatn = localFont({
  src: './fonts/Vazirmatn.woff2',
  weight: '100 900',
  display: 'swap',
});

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
