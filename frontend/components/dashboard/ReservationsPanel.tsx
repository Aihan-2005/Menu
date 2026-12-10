'use client';

import { CalendarDays, Plus, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { reservationsAPI } from '@/lib/api/reservationsAPI';
import { tablesAPI } from '@/lib/api/tablesAPI';
import { messageOf } from '@/lib/api';
import { useResource } from '@/hooks/useResource';
import { ErrorBanner, Field, inputClass, Notice, price } from '@/components/phase1/ui';
import { Badge, dashboardAction, dashboardPrimary, localDate, number, OrderBadge } from './dashboardUI';
import type { Reservation } from '@/types';

const labels = {
  booked: ['رزرو شده', 'bg-amber-100 text-amber-950'],
  seated: ['مهمان حاضر', 'bg-emerald-100 text-emerald-950'],
  completed: ['پایان‌یافته', 'bg-stone-200 text-stone-800'],
  cancelled: ['لغو شده', 'bg-rose-100 text-rose-950'],
} as const;

function ReservationOrders({ id }: { id: string }) {
  const load = useCallback(() => reservationsAPI.orders(id), [id]);
  const orders = useResource(load, [], 10000);
  return <div className="space-y-2 rounded-xl border border-stone-200 p-3">
    <h4 className="font-bold">سفارش‌های این رزرو</h4>
    <ErrorBanner message={orders.error} />
    {orders.loading ? <Notice>در حال دریافت سفارش‌ها…</Notice> : orders.data.length === 0 && !orders.error ? (
      <Notice>سفارشی برای این رزرو ثبت نشده است.</Notice>
    ) : orders.data.map(order => <div key={order._id} className="flex flex-wrap items-center justify-between gap-2 border-t pt-2 text-sm">
      <bdi>{order._id.slice(-6)}</bdi><OrderBadge status={order.status} /><strong>{price(order.totalAmount)}</strong>
    </div>)}
  </div>;
}

export default function ReservationsPanel({ slug, canManageOrders, active }: { slug: string; canManageOrders: boolean; active: boolean }) {
  const [history, setHistory] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const fetchReservations = useCallback(() => reservationsAPI.list(history), [history]);
  const reservations = useResource(fetchReservations, [], 15000);
  const tables = useResource(tablesAPI.getAll, [], 15000);
  const [name, setName] = useState('');
  const [partySize, setPartySize] = useState('2');
  const [tableId, setTableId] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [duration, setDuration] = useState('90');
  const [links, setLinks] = useState<Record<string, { url: string; expiresAt: string }>>({});
  const [expanded, setExpanded] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const lock = useRef(false);
  const wasActive = useRef(active);

  useEffect(() => {
    if (active && !wasActive.current) { void reservations.reload(); void tables.reload(); }
    wasActive.current = active;
  }, [active, reservations.reload, tables.reload]);

  async function action(work: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try { await work(); await Promise.all([reservations.reload(), tables.reload()]); }
    catch (error) { setError(messageOf(error)); }
    finally { setBusy(false); lock.current = false; }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void action(async () => {
      const date = new Date(`${startsAt}+03:30`);
      if (Number.isNaN(date.getTime())) throw new Error('زمان رزرو معتبر نیست.');
      await reservationsAPI.create({ guestName: name, tableId, partySize: Number(partySize), startsAt: date.toISOString(), durationMinutes: Number(duration) });
      setName('');
      setShowForm(false);
      setHistory(false);
    });
  }

  function checkIn(reservation: Reservation) {
    void action(async () => {
      const result = await reservationsAPI.checkIn(reservation._id);
      const url = `${window.location.origin}/menu/${encodeURIComponent(slug)}?table=${encodeURIComponent(result.qrCode)}#session=${encodeURIComponent(result.token)}`;
      setLinks(old => ({ ...old, [reservation._id]: { url, expiresAt: result.expiresAt } }));
    });
  }

  const visible = reservations.data.filter(item => history === (item.status === 'completed' || item.status === 'cancelled'));

  return <section className="space-y-4" aria-labelledby="reservations-title">
    <header className="flex flex-wrap items-end justify-between gap-2">
      <div><h2 id="reservations-title" className="text-2xl font-black sm:text-3xl">رزرو میز</h2><p className="mt-1 text-sm text-stone-600">ثبت رزرو، اعلام حضور مهمان و دریافت QR سفارش همان میز</p></div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={dashboardPrimary} aria-expanded={showForm} onClick={() => setShowForm(!showForm)}>
          {showForm ? <X className="me-1 size-4" aria-hidden="true" /> : <Plus className="me-1 size-4" aria-hidden="true" />}
          {showForm ? 'بستن فرم' : 'رزرو جدید'}
        </button>
        <button type="button" className={dashboardAction} onClick={() => { void reservations.reload(); void tables.reload(); }}>به‌روزرسانی</button>
      </div>
    </header>
    <ErrorBanner message={error || reservations.error || tables.error} />
    {showForm && <form onSubmit={submit} className="grid gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-3">
      <Field label="نام مهمان"><input required maxLength={100} className={inputClass} value={name} onChange={event => setName(event.target.value)} /></Field>
      <Field label="تعداد مهمان"><input type="number" required min={1} max={20} className={inputClass} value={partySize} onChange={event => setPartySize(event.target.value)} /></Field>
      <Field label="شماره میز"><select required className={inputClass} value={tableId} onChange={event => setTableId(event.target.value)}>
        <option value="">انتخاب میز</option>
        {tables.data.filter(table => table.isActive).map(table => <option key={table._id} value={table._id} disabled={table.capacity < Number(partySize)}>
          میز {number(table.tableNumber)} · ظرفیت {number(table.capacity)}
        </option>)}
      </select></Field>
      <Field label="شروع (ساعت تهران)"><input required type="datetime-local" className={`${inputClass} min-w-0`} value={startsAt} onChange={event => setStartsAt(event.target.value)} /></Field>
      <Field label="مدت رزرو (دقیقه)"><input required type="number" className={inputClass} min={30} max={240} value={duration} onChange={event => setDuration(event.target.value)} /></Field>
      <button className={`${dashboardPrimary} self-end`} disabled={busy}>ثبت رزرو</button>
    </form>}
    <div className="flex gap-2">
      <button type="button" className={history ? dashboardAction : dashboardPrimary} aria-pressed={!history} onClick={() => setHistory(false)}>رزروهای فعال</button>
      <button type="button" className={history ? dashboardPrimary : dashboardAction} aria-pressed={history} onClick={() => setHistory(true)}>سوابق رزرو</button>
    </div>
    {reservations.loading ? <Notice>در حال دریافت رزروها…</Notice> : !visible.length && !reservations.error ? <div role="status" className="grid justify-items-center gap-2 rounded-2xl border border-dashed border-[#d8d7ca] bg-white/70 p-8 text-center"><CalendarDays aria-hidden="true" className="size-7 text-[#517462]" /><p className="font-bold">رزروی در این فهرست نیست.</p></div> : (
      <div className="grid grid-cols-1 items-start gap-3 md:grid-cols-2">
        {visible.map(reservation => {
          const table = tables.data.find(table => table._id === reservation.tableId);
          const [label, tone] = labels[reservation.status];
          const link = links[reservation._id];
          return <article key={reservation._id} className="min-w-0 space-y-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0"><h3 className="break-words font-extrabold">{reservation.guestName}</h3>
                <p className="text-sm text-stone-600">{table ? `میز ${number(table.tableNumber)}` : 'شمارهٔ میز در دسترس نیست'} · {number(reservation.partySize)} نفر</p>
              </div>
              <Badge className={tone}>{label}</Badge>
            </div>
            <p className="text-sm">{localDate.format(new Date(reservation.startsAt))} تا {localDate.format(new Date(reservation.endsAt))}</p>
            <div className="flex flex-wrap gap-2">
              {reservation.status === 'booked' && <>
                <button type="button" className={dashboardPrimary} disabled={busy} onClick={() => checkIn(reservation)}>ثبت حضور و باز کردن میز</button>
                <button type="button" className={dashboardAction} disabled={busy} onClick={() => {
                  if (confirm('این رزرو لغو شود؟')) void action(async () => { await reservationsAPI.cancel(reservation._id); });
                }}>لغو رزرو</button>
              </>}
              {reservation.status === 'seated' && <button type="button" className={dashboardAction} disabled={busy} onClick={() => {
                if (confirm('مهمان‌ها رفته‌اند و میز خالی است؟')) void action(async () => { await tablesAPI.closeSession(reservation.tableId, { reservationId: reservation._id }); });
              }}>میز خالی شد</button>}
              {canManageOrders && ['seated', 'completed'].includes(reservation.status) && (
                <button type="button" className={dashboardAction} aria-expanded={expanded === reservation._id}
                  onClick={() => setExpanded(expanded === reservation._id ? null : reservation._id)}>سفارش‌های این رزرو</button>
              )}
            </div>
            {reservation.status === 'seated' && link && Date.parse(link.expiresAt) > Date.now() && <div className="space-y-2 rounded-xl bg-[#eaf4ed] p-3">
              <Field label="لینک سفارش مهمان"><input dir="ltr" className={inputClass} readOnly value={link.url} onFocus={event => event.target.select()} /></Field>
              <QRCodeSVG value={link.url} size={144} includeMargin />
            </div>}
            {expanded === reservation._id && <ReservationOrders key={reservation._id} id={reservation._id} />}
          </article>;
        })}
      </div>
    )}
  </section>;
}
