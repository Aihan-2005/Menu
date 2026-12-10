'use client';

import Link from 'next/link';
import { useCallback, useRef, useState, type FormEvent } from 'react';
import { Building2, ChevronLeft, KeyRound, Plus, Search } from 'lucide-react';
import { superAdminAPI } from '@/lib/api/superAdminAPI';
import { useResource } from '@/hooks/useResource';
import { messageOf } from '@/lib/api';
import { Badge, dashboardAction, dashboardPrimary, number } from '@/components/dashboard/dashboardUI';
import { Field, Panel, ErrorBanner, Notice, inputClass } from '@/components/phase1/ui';
import type { RestaurantType } from '@/types';

const blank = { name: '', slug: '', type: 'cafe' as RestaurantType, username: '', email: '', password: '' };
const kinds = { cafe: 'کافه', restaurant: 'رستوران', 'fast-food': 'فست‌فود' };
const statusLabels = { all: 'همهٔ مجموعه‌ها', active: 'فعال', inactive: 'غیرفعال' };

export default function PlatformDirectory() {
  const [filter, setFilter] = useState({ page: 1, query: '', status: 'all' as keyof typeof statusLabels });
  const [draftSearch, setDraftSearch] = useState('');
  const load = useCallback(() => superAdminAPI.browse(filter), [filter]);
  const directory = useResource<Awaited<ReturnType<typeof superAdminAPI.browse>> | null>(load, null, 0, '/super-admin/login');
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState(blank);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const lock = useRef(false);

  async function create(event: FormEvent) {
    event.preventDefault();
    if (lock.current) return;
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug) || form.slug.length < 3 || form.slug.length > 64) {
      setError('شناسه آدرس باید ۳ تا ۶۴ کاراکتر انگلیسی کوچک، عدد یا خط تیره بین کلمات باشد.');
      return;
    }
    if (new TextEncoder().encode(form.password).length > 72) {
      setError('رمز عبور نباید بیش از ۷۲ بایت باشد.');
      return;
    }
    lock.current = true;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const { restaurant } = await superAdminAPI.create({
        name: form.name.trim(), slug: form.slug, type: form.type,
        owner: { username: form.username.trim(), email: form.email.trim(), password: form.password },
      });
      setForm(blank);
      setShowCreate(false);
      setNotice(`مجموعه «${restaurant.name}» ایجاد شد.`);
      if (filter.page === 1 && !filter.query && filter.status === 'all') await directory.reload();
      else {
        setDraftSearch('');
        setFilter({ page: 1, query: '', status: 'all' });
      }
    } catch (error) { setError(messageOf(error)); }
    finally { setBusy(false); lock.current = false; }
  }

  const data = directory.data;
  const pages = Math.max(1, Math.ceil((data?.total ?? 0) / (data?.pageSize ?? 24)));

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-black">مجموعه‌ها و منوها</h1>
          <p className="mt-1 text-sm text-stone-700">مجموعه را برای مدیریت منو، کلید و اعتبار AI انتخاب کنید.</p>
        </div>
        <button type="button" className={dashboardPrimary} aria-expanded={showCreate} onClick={() => setShowCreate(!showCreate)}>
          <Plus aria-hidden="true" className="me-1 size-4" />{showCreate ? 'بستن فرم' : 'مجموعهٔ جدید'}
        </button>
      </header>
      <ErrorBanner message={error || directory.error} />
      {notice && <Notice>{notice}</Notice>}

      {showCreate && <Panel title="ایجاد مجموعه و حساب مالک">
        <form onSubmit={create} className="grid gap-3 md:grid-cols-2">
          <Field label="نام مجموعه"><input className={inputClass} required minLength={2} maxLength={100} disabled={busy} value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} /></Field>
          <Field label="شناسه آدرس"><input dir="ltr" className={inputClass} required minLength={3} maxLength={64} disabled={busy} value={form.slug} onChange={event => setForm({ ...form, slug: event.target.value.toLowerCase() })} /></Field>
          <Field label="نوع مجموعه"><select className={inputClass} disabled={busy} value={form.type} onChange={event => setForm({ ...form, type: event.target.value as RestaurantType })}>
            {Object.entries(kinds).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select></Field>
          <Field label="نام کاربری مالک"><input className={inputClass} required minLength={3} maxLength={50} disabled={busy} value={form.username} onChange={event => setForm({ ...form, username: event.target.value })} /></Field>
          <Field label="ایمیل مالک"><input dir="ltr" className={inputClass} type="email" required maxLength={254} disabled={busy} value={form.email} onChange={event => setForm({ ...form, email: event.target.value })} /></Field>
          <Field label="رمز اولیهٔ مالک"><input type="password" autoComplete="new-password" className={inputClass} required minLength={12} maxLength={72} disabled={busy} value={form.password} onChange={event => setForm({ ...form, password: event.target.value })} /></Field>
          <button className={`${dashboardPrimary} md:w-fit`} disabled={busy}>{busy ? 'در حال ایجاد…' : 'ایجاد مجموعه'}</button>
        </form>
      </Panel>}

      <section aria-labelledby="directory-title" className="space-y-4 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="directory-title" className="text-lg font-extrabold">فهرست مجموعه‌ها</h2>
          {!directory.loading && data && <p className="text-sm text-stone-600">{number(data.total)} مجموعه</p>}
        </div>
        <form className="flex flex-wrap items-end gap-2" onSubmit={event => {
          event.preventDefault();
          setFilter(previous => ({ ...previous, query: draftSearch.trim(), page: 1 }));
        }}>
          <div className="min-w-0 flex-1 basis-48">
            <Field label="نام یا شناسهٔ مجموعه"><input type="search" className={inputClass} maxLength={100} value={draftSearch} onChange={event => setDraftSearch(event.target.value)} /></Field>
          </div>
          <Field label="وضعیت"><select className={inputClass} value={filter.status} onChange={event => setFilter(previous => ({
            ...previous, status: event.target.value as keyof typeof statusLabels, page: 1,
          }))}>{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></Field>
          <button className={dashboardAction}><Search aria-hidden="true" className="me-1 size-4" />جست‌وجو</button>
        </form>

        {directory.loading ? <Notice>در حال دریافت مجموعه‌ها…</Notice> : !data?.items.length ? (
          <Notice>{directory.error ? 'دریافت فهرست انجام نشد.' : 'مجموعه‌ای یافت نشد.'}</Notice>
        ) : <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.items.map(item => <article key={item._id} className="min-w-0 space-y-3 rounded-2xl border border-[#e4e4db] p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <span className="grid size-10 place-items-center rounded-xl bg-[#e9f1e7] text-[#16473a]"><Building2 aria-hidden="true" className="size-5" /></span>
              <Badge className={item.isActive ? 'bg-emerald-100 text-emerald-900' : 'bg-stone-200 text-stone-700'}>{item.isActive ? 'فعال' : 'غیرفعال'}</Badge>
            </div>
            <div className="min-w-0">
              <h3 className="break-words text-lg font-extrabold">{item.name}</h3>
              <p className="break-words text-sm text-stone-600">{kinds[item.type]} · <bdi>{item.slug}</bdi></p>
            </div>
            <Link className={`${dashboardAction} w-full justify-between`} href={`/super-admin/restaurants/${item._id}`}>
              <span className="flex items-center gap-2"><KeyRound aria-hidden="true" className="size-4" />مدیریت مجموعه</span>
              <ChevronLeft aria-hidden="true" className="size-4" />
            </Link>
          </article>)}
        </div>}

        {pages > 1 && <nav aria-label="صفحه‌های فهرست" className="flex flex-wrap items-center gap-2">
          <button className={dashboardAction} type="button" disabled={directory.loading || filter.page <= 1}
            onClick={() => setFilter(previous => ({ ...previous, page: previous.page - 1 }))}>قبلی</button>
          <span className="px-2 text-sm">{number(filter.page)} از {number(pages)}</span>
          <button className={dashboardAction} type="button" disabled={directory.loading || filter.page >= pages}
            onClick={() => setFilter(previous => ({ ...previous, page: previous.page + 1 }))}>بعدی</button>
        </nav>}
      </section>
    </>
  );
}
