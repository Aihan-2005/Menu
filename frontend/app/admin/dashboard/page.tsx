'use client';

import { useState } from 'react';
import { ArrowUpRight, BarChart3, CalendarDays, ClipboardList, LayoutGrid, LogOut, Palette, Package, Users, Utensils } from 'lucide-react';
import { useProtectedPage } from '@/hooks/useProtectedPage';
import { useResource } from '@/hooks/useResource';
import { restaurantsAPI } from '@/lib/api/restaurantsAPI';
import type { ManagedRestaurant, User } from '@/types';
import { ErrorBanner, Notice } from '@/components/phase1/ui';
import AnalyticsPanel from '@/components/dashboard/AnalyticsPanel';
import ReservationsPanel from '@/components/dashboard/ReservationsPanel';
import OrdersPanel from '@/components/dashboard/OrdersPanel';
import TablesPanel from '@/components/dashboard/TablesPanel';
import ProductsPanel from '@/components/dashboard/ProductsPanel';
import StaffPanel from '@/components/dashboard/StaffPanel';
import ThemePanel from '@/components/dashboard/ThemePanel';
import { dashboardAction } from '@/components/dashboard/dashboardUI';

const tabs = [
  { id: 'orders', icon: ClipboardList, label: 'سفارش‌ها', operational: true },
  { id: 'reservations', icon: CalendarDays, label: 'رزرو میز', operational: true },
  { id: 'tables', icon: LayoutGrid, label: 'میزها', operational: true },
  { id: 'analytics', icon: BarChart3, label: 'تحلیل‌ها', operational: false },
  { id: 'products', icon: Package, label: 'محصولات', operational: false },
  { id: 'staff', icon: Users, label: 'کارکنان', operational: false },
  { id: 'theme', icon: Palette, label: 'ظاهر منو', operational: false },
] as const;
type Tab = typeof tabs[number]['id'];
const roleLabels = { owner: 'مالک', manager: 'مدیر', waiter: 'گارسون', super_admin: 'مدیر مرکزی' };

function TenantDashboard({ user, logout, loggingOut }: { user: User; logout: () => void; loggingOut: boolean }) {
  const restaurant = useResource<ManagedRestaurant | null>(restaurantsAPI.me, null);
  const [tab, setTab] = useState<Tab>(user.role === 'waiter' ? 'reservations' : 'orders');
  const [openedAnalytics, setOpenedAnalytics] = useState(false);
  const [openOrders, setOpenOrders] = useState(0);
  const canEdit = user.role === 'owner' || user.role === 'manager';
  const restaurantData = restaurant.data;

  function selectTab(next: Tab) {
    if (next === 'analytics') setOpenedAnalytics(true);
    setTab(next);
  }

  const sections = tabs.filter(item => canEdit || item.operational);

  return (
    <div className="lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] xl:grid-cols-[17rem_minmax(0,1fr)]">
      <aside className="bg-[#162921] text-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col">
        <header className="flex items-center justify-between gap-3 px-4 py-4 lg:px-5 lg:py-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#dce8d7] text-[#162921] lg:size-11">
              <Utensils aria-hidden="true" className="size-5" />
            </span>
            <div className="min-w-0">
              <h1 className="break-words text-base font-black lg:text-lg">{restaurantData?.name ?? 'پنل مجموعه'}</h1>
              <p className="break-words text-xs text-[#cadacc]">{roleLabels[user.role]} · <bdi>{user.username}</bdi></p>
            </div>
          </div>
          <button type="button" aria-label="خروج" className="grid size-11 shrink-0 place-items-center rounded-xl border border-white/25 text-white hover:bg-white/10 focus-visible:outline focus-visible:outline-2 disabled:opacity-50" disabled={loggingOut} onClick={logout}>
            <LogOut aria-hidden="true" className="size-[18px]" />
          </button>
        </header>
        {restaurantData && !restaurant.error && <>
          <nav aria-label="بخش‌های مدیریت" className={`grid gap-1.5 px-3 pb-3 sm:flex sm:flex-wrap lg:flex-col lg:flex-nowrap lg:px-4 lg:pb-4 ${sections.length >= 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
            {sections.map(item => (
              <button key={item.id} type="button" aria-current={tab === item.id ? 'page' : undefined}
                className={`flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-xl px-1.5 py-2 text-xs sm:text-sm lg:justify-start font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 lg:w-full lg:gap-3 lg:px-4 ${item.id === tab ? 'bg-[#dce8d7] text-[#182a23]' : 'bg-white/10 text-white hover:bg-white/20 lg:bg-transparent'}`}
                onClick={() => selectTab(item.id)}>
                <item.icon aria-hidden="true" className="size-4 shrink-0 lg:size-[18px]" />
                {item.label}
                {item.id === 'orders' && openOrders > 0 && <span aria-hidden="true" className="shrink-0 rounded-full bg-amber-100 px-1 text-[0.625rem] font-black text-amber-950 lg:ms-auto lg:px-2 lg:text-xs">
                  {openOrders > 99 ? '۹۹+' : openOrders.toLocaleString('fa-IR')}
                </span>}
              </button>
            ))}
          </nav>
          <p aria-live="polite" className="sr-only">{openOrders > 0 ? `${openOrders.toLocaleString('fa-IR')} سفارش باز` : ''}</p>
          <a className="mx-4 mb-4 mt-auto hidden min-h-11 items-center justify-between gap-2 rounded-xl border border-white/20 px-4 text-sm font-bold text-white hover:bg-white/10 lg:flex"
            href={`/menu/${encodeURIComponent(restaurantData.slug)}`} target="_blank" rel="noreferrer">
            مشاهدهٔ منو <ArrowUpRight aria-hidden="true" className="size-4" />
          </a>
        </>}
      </aside>

      <div className="min-w-0">
       <div className="mx-auto max-w-7xl space-y-4 px-3 py-4 sm:space-y-5 sm:px-6 sm:py-6 lg:px-8">
        {restaurant.loading ? <Notice>در حال دریافت مجموعه…</Notice> : restaurant.error || !restaurantData ? (
          <><ErrorBanner message={restaurant.error || 'مجموعه یافت نشد.'} /><button className={dashboardAction} onClick={() => void restaurant.reload()}>تلاش مجدد</button></>
        ) : <>
          <div className="flex items-center justify-between gap-2 border-b border-[#e7e1d6] pb-3 lg:hidden">
            <p className="text-sm font-bold text-[#3a5145]">پنل مجموعه</p>
            <a className="inline-flex min-h-10 items-center gap-1 rounded-xl bg-white px-3 text-sm font-bold text-[#203c30] hover:bg-[#e6eee5]"
              href={`/menu/${encodeURIComponent(restaurantData.slug)}`} target="_blank" rel="noreferrer">مشاهدهٔ منو <ArrowUpRight aria-hidden="true" className="size-4" /></a>
          </div>
          {/* Retain operational drafts and temporary QR links across tabs. */}
          <div hidden={tab !== 'orders'}><OrdersPanel canManage={canEdit} active={tab === 'orders'} onOpenCountChange={setOpenOrders} /></div>
          <div hidden={tab !== 'reservations'}><ReservationsPanel slug={restaurantData.slug} canManageOrders={canEdit} active={tab === 'reservations'} /></div>
          <div hidden={tab !== 'tables'}><TablesPanel slug={restaurantData.slug} canEdit={canEdit} active={tab === 'tables'} /></div>
          {canEdit && <>
            {openedAnalytics && <div hidden={tab !== 'analytics'}><AnalyticsPanel /></div>}
            <div hidden={tab !== 'products'}><ProductsPanel /></div>
            <div hidden={tab !== 'staff'}><StaffPanel owner={user.role === 'owner'} /></div>
            <div hidden={tab !== 'theme'}><ThemePanel restaurant={restaurantData} onSaved={updated => restaurant.replace(() => updated)} /></div>
          </>}
        </>}
       </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const auth = useProtectedPage('tenant');
  return (
    <main dir="rtl" className="min-h-screen bg-[#f7f5ef] text-stone-900">
      {auth.error && <div className="p-3"><ErrorBanner message={auth.error} /></div>}
      {auth.loading ? <div className="mx-auto max-w-6xl p-4"><Notice>در حال بررسی دسترسی…</Notice></div>
        : auth.user ? <TenantDashboard key={auth.user.id} user={auth.user} logout={() => void auth.logout()} loggingOut={auth.loggingOut} />
        : <div className="flex flex-wrap gap-2 p-4">
          {auth.error && <button className={dashboardAction} onClick={auth.retry}>تلاش مجدد</button>}
          <a className={dashboardAction} href="/admin/login">ورود</a>
          {auth.error && <button className={dashboardAction} disabled={auth.loggingOut} onClick={() => void auth.logout()}>خروج</button>}
        </div>}
    </main>
  );
}
