import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';
export const metadata: Metadata = {
    title: 'Smart Menu', description: 'منوی دیجیتال و مدیریت سفارش',
    referrer: 'no-referrer',
};
export default function RootLayout({ children }: {
    children: ReactNode;
}) {
    return <html lang="fa" dir="rtl"><body className="font-sans">{children}</body></html>;
}
