'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { LogOut, ShieldCheck } from 'lucide-react';
import { useProtectedPage } from '@/hooks/useProtectedPage';
import { ErrorBanner, Notice } from '@/components/phase1/ui';
import { dashboardAction } from '@/components/dashboard/dashboardUI';
import { vazirmatn } from '@/fonts/vazirmatn';

export default function PlatformLayout({ children }: { children: ReactNode }) {
  const auth = useProtectedPage('platform');

  return (
    <main dir="rtl" className={`${vazirmatn.className} min-h-screen bg-[#f5f4ee] text-stone-900`}>
      <header className="bg-[#162921] text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-7">
          <Link href="/super-admin" className="flex min-w-0 items-center gap-2.5 rounded-lg focus-visible:outline focus-visible:outline-2">
            <ShieldCheck aria-hidden="true" className="size-7 shrink-0 text-[#cde1d1]" />
            <span className="text-lg font-black">مدیریت مرکزی</span>
          </Link>
          {auth.user && (
            <div className="flex min-w-0 items-center gap-3">
              <bdi className="max-w-44 truncate text-sm text-[#d8e7dc]">{auth.user.username}</bdi>
              <button type="button" className={dashboardAction} disabled={auth.loggingOut} onClick={() => void auth.logout()}>
                <LogOut aria-hidden="true" className="ms-1 size-4" />{auth.loggingOut ? 'در حال خروج…' : 'خروج'}
              </button>
            </div>
          )}
        </div>
      </header>
      <div className="mx-auto max-w-6xl space-y-5 px-4 py-5 sm:px-7 sm:py-8">
        <ErrorBanner message={auth.error} />
        {auth.loading ? <Notice>در حال بررسی دسترسی…</Notice> : auth.user ? (
          <div key={auth.user.id} className="space-y-5">{children}</div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {auth.error && <button type="button" className={dashboardAction} onClick={auth.retry}>تلاش مجدد</button>}
            <Link className={dashboardAction} href="/super-admin/login">ورود به مدیریت مرکزی</Link>
            {auth.error && <button type="button" className={dashboardAction} disabled={auth.loggingOut} onClick={() => void auth.logout()}>خروج</button>}
          </div>
        )}
      </div>
    </main>
  );
}
