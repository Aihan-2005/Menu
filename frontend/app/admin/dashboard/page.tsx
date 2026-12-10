'use client';

import { useState } from 'react';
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
import { dashboardAction, dashboardPrimary } from '@/components/dashboard/dashboardUI';

const tabs = [
  { id: 'orders', label: 'سفارش‌ها', operational: false },
  { id: 'reservations', label: 'رزرو میز', operational: true },
  { id: 'tables', label: 'میزها', operational: true },
  { id: 'analytics', label: 'تحلیل‌ها', operational: false },
  { id: 'products', label: 'محصولات', operational: false },
  { id: 'staff', label: 'کارکنان', operational: false },
  { id: 'theme', label: 'ظاهر منو', operational: false },
] as const;
type Tab = typeof tabs[number]['id'];
const roleLabels = { owner: 'مالک', manager: 'مدیر', waiter: 'گارسون', super_admin: 'مدیر مرکزی' };

function TenantDashboard({ user, logout, loggingOut }: { user: User; logout: () => void; loggingOut: boolean }) {
  const restaurant = useResource<ManagedRestaurant | null>(restaurantsAPI.me, null);
  const [tab, setTab] = useState<Tab>(user.role === 'waiter' ? 'reservations' : 'orders');
  const [openedAnalytics, setOpenedAnalytics] = useState(false);
  const canEdit = user.role === 'owner' || user.role === 'manager';
  const restaurantData = restaurant.data;

  function selectTab(next: Tab) {
    if (next === 'analytics') setOpenedAnalytics(true);
    setTab(next);
  }

  return <>
    <header className="rounded-3xl bg-[#163d33] p-4 text-white shadow-sm sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm text-[#d3e8db]">{roleLabels[user.role]} · <bdi>{user.username}</bdi></p>
          <h1 className="mt-1.5 break-words text-2xl font-extrabold sm:text-4xl">{restaurantData?.name ?? 'پنل مجموعه'}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {restaurantData && <a className={dashboardAction} href={`/menu/${encodeURIComponent(restaurantData.slug)}`} target="_blank" rel="noreferrer">مشاهدهٔ منو</a>}
          <button className="min-h-11 rounded-xl border border-white/40 px-4 text-sm font-bold hover:bg-white/10 disabled:opacity-50" disabled={loggingOut} onClick={logout}>خروج</button>
        </div>
      </div>
    </header>
    {restaurant.loading ? <Notice>در حال دریافت مجموعه…</Notice> : restaurant.error || !restaurantData ? (
      <><ErrorBanner message={restaurant.error || 'مجموعه یافت نشد.'} /><button className={dashboardAction} onClick={() => void restaurant.reload()}>تلاش مجدد</button></>
    ) : <>
      <nav aria-label="بخش‌های مدیریت" className="grid grid-cols-3 gap-1.5 rounded-2xl border border-[#dedfd7] bg-[#fffefa] p-2 sm:flex sm:flex-wrap">
        {tabs.filter(item => canEdit || item.operational).map(item => (
          <button key={item.id} type="button" aria-current={tab === item.id ? 'page' : undefined}
            className={item.id === tab ? dashboardPrimary : dashboardAction} onClick={() => selectTab(item.id)}>{item.label}</button>
        ))}
      </nav>
      {/* Retain operational drafts and temporary QR links across tabs. */}
      {canEdit && <div hidden={tab !== 'orders'}><OrdersPanel /></div>}
      <div hidden={tab !== 'reservations'}><ReservationsPanel slug={restaurantData.slug} canManageOrders={canEdit} active={tab === 'reservations'} /></div>
      <div hidden={tab !== 'tables'}><TablesPanel slug={restaurantData.slug} canEdit={canEdit} active={tab === 'tables'} /></div>
      {canEdit && <>
        {openedAnalytics && <div hidden={tab !== 'analytics'}><AnalyticsPanel /></div>}
        <div hidden={tab !== 'products'}><ProductsPanel /></div>
        <div hidden={tab !== 'staff'}><StaffPanel owner={user.role === 'owner'} /></div>
        <div hidden={tab !== 'theme'}><ThemePanel restaurant={restaurantData} onSaved={updated => restaurant.replace(() => updated)} /></div>
      </>}
    </>}
  </>;
}

export default function Dashboard() {
  const auth = useProtectedPage('tenant');
  return (
    <main dir="rtl" className="min-h-screen bg-[#f1f3eb] px-3 py-4 text-stone-900 sm:p-8">
      <div className="mx-auto max-w-6xl space-y-4 sm:space-y-5">
        <ErrorBanner message={auth.error} />
        {auth.loading ? <Notice>در حال بررسی دسترسی…</Notice>
          : auth.user ? <TenantDashboard key={auth.user.id} user={auth.user} logout={() => void auth.logout()} loggingOut={auth.loggingOut} />
          : <div className="flex flex-wrap gap-2">
            {auth.error && <button className={dashboardAction} onClick={auth.retry}>تلاش مجدد</button>}
            <a className={dashboardAction} href="/admin/login">ورود</a>
            {auth.error && <button className={dashboardAction} disabled={auth.loggingOut} onClick={() => void auth.logout()}>خروج</button>}
          </div>}
      </div>
    </main>
  );
}
