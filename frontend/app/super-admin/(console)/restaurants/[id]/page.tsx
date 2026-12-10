'use client';

import Link from 'next/link';
import { useCallback, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import AIWalletPanel from '@/components/platform/AIWalletPanel';
import { useResource } from '@/hooks/useResource';
import { superAdminAPI } from '@/lib/api/superAdminAPI';
import { messageOf } from '@/lib/api';
import { ErrorBanner, Notice, Panel } from '@/components/phase1/ui';
import { Badge, dashboardAction, Metric, number } from '@/components/dashboard/dashboardUI';

export default function RestaurantConsole({ params: { id } }: { params: { id: string } }) {
  const load = useCallback(() => superAdminAPI.getRestaurant(id), [id]);
  const resource = useResource<Awaited<ReturnType<typeof superAdminAPI.getRestaurant>> | null>(load, null, 0, '/super-admin/login');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const detail = resource.data;

  async function toggle() {
    if (!detail || lock.current) return;
    const active = !detail.restaurant.isActive;
    if (!active && !window.confirm('مجموعه غیرفعال شود؟ منوی عمومی و عملیات مجموعه متوقف می‌شوند.')) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      const restaurant = await superAdminAPI.setActive(id, active);
      resource.replace(previous => previous ? { ...previous, restaurant } : previous);
    } catch (error) { setError(messageOf(error)); }
    finally { setBusy(false); lock.current = false; }
  }

  return <>
    <Link href="/super-admin" className={dashboardAction}><ArrowRight aria-hidden="true" className="me-1 size-4" />فهرست مجموعه‌ها</Link>
    <ErrorBanner message={error || resource.error} />
    {resource.loading ? <Notice>در حال دریافت مجموعه…</Notice> : !detail ? (
      <button type="button" className={dashboardAction} onClick={() => void resource.reload()}>تلاش مجدد</button>
    ) : <>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="break-words text-3xl font-black">{detail.restaurant.name}</h1>
          <p className="mt-1 break-all text-sm text-stone-600"><bdi>{detail.restaurant.slug}</bdi></p>
        </div>
        <Badge className={detail.restaurant.isActive ? 'bg-emerald-100 text-emerald-950' : 'bg-stone-200 text-stone-800'}>
          {detail.restaurant.isActive ? 'مجموعهٔ فعال' : 'مجموعهٔ غیرفعال'}
        </Badge>
      </header>
      <Panel title="منوی عمومی و وضعیت مجموعه">
        <dl className="mb-3 grid grid-cols-2 gap-2">
          <Metric label="محصولات ثبت‌شده">{number(detail.products)}</Metric>
          <Metric label="محصولات قابل سفارش">{number(detail.available)}</Metric>
        </dl>
        <div className="flex flex-wrap gap-2">
          {detail.restaurant.isActive && <a className={dashboardAction} href={`/menu/${encodeURIComponent(detail.restaurant.slug)}`} target="_blank" rel="noreferrer">
            مشاهدهٔ منوی عمومی <ArrowUpRight aria-hidden="true" className="ms-1 size-4" />
          </a>}
          <button type="button" className={dashboardAction} disabled={busy} onClick={() => void toggle()}>
            {detail.restaurant.isActive ? 'غیرفعال‌سازی مجموعه' : 'فعال‌سازی مجموعه'}
          </button>
        </div>
      </Panel>
      <AIWalletPanel id={id} />
    </>}
  </>;
}
