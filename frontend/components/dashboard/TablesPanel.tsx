'use client';

import { Armchair, Users, CircleOff } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { useResource } from '@/hooks/useResource';
import { tablesAPI } from '@/lib/api/tablesAPI';
import { messageOf } from '@/lib/api';
import type { Table } from '@/types';
import { ErrorBanner, Field, inputClass, Notice } from '@/components/phase1/ui';
import { Badge, dashboardAction, dashboardPrimary, localDate, Metric, number, tableStatus, tableStatuses } from './dashboardUI';

const states = ['ready', 'open', 'disabled'] as const;
const statusIcons = { ready: Armchair, open: Users, disabled: CircleOff };
type TableFilter = 'all' | typeof states[number];

export default function TablesPanel({ slug, canEdit, active }: { slug: string; canEdit: boolean; active: boolean }) {
  const tables = useResource(tablesAPI.getAll, [], 15000);
  const [tableNumber, setTableNumber] = useState('1');
  const [capacity, setCapacity] = useState('4');
  const [editing, setEditing] = useState<string | null>(null);
  const [links, setLinks] = useState<Record<string, { url: string; expiresAt: string }>>({});
  const [origin, setOrigin] = useState('');
  const [qr, setQR] = useState<string | null>(null);
  const [filter, setFilter] = useState<TableFilter>('all');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const lock = useRef(false);
  const wasActive = useRef(active);
  useEffect(() => {
    if (active && !wasActive.current) void tables.reload();
    wasActive.current = active;
  }, [active, tables.reload]);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  function clearLink(id: string) {
    setLinks(old => {
      const next = { ...old };
      delete next[id];
      return next;
    });
  }

  function replaceTable(updated: Table) {
    tables.replace(old => [...old.filter(table => table._id !== updated._id), updated].sort((a, b) => a.tableNumber - b.tableNumber));
  }

  async function action(work: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      await work();
      await tables.reload();
    } catch (error) {
      setError(messageOf(error));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const n = Number(tableNumber);
    const c = Number(capacity);
    if (!Number.isInteger(n) || n < 1 || n > 10000 || !Number.isInteger(c) || c < 1 || c > 20) {
      setError('شماره و ظرفیت میز معتبر نیست.');
      return;
    }
    void action(async () => {
      const values = { tableNumber: n, capacity: c };
      if (editing) replaceTable(await tablesAPI.update(editing, values));
      else {
        replaceTable(await tablesAPI.create(values));
        setTableNumber(String(Math.min(n + 1, 10000)));
      }
      setEditing(null);
    });
  }

  function open(table: Table) {
    void action(async () => {
      const session = await tablesAPI.openSession(table._id);
      const url = `${window.location.origin}/menu/${encodeURIComponent(slug)}?table=${encodeURIComponent(session.qrCode)}#session=${encodeURIComponent(session.token)}`;
      setLinks(old => ({ ...old, [table._id]: { url, expiresAt: session.expiresAt } }));
      replaceTable({ ...table, sessionExpiresAt: session.expiresAt });
    });
  }

  function close(table: Table) {
    if (!confirm('مهمان‌ها رفته‌اند و میز خالی است؟')) return;
    void action(async () => {
      await tablesAPI.closeSession(table._id, table.reservationId
        ? { reservationId: table.reservationId } : { expiresAt: table.sessionExpiresAt ?? undefined });
      clearLink(table._id);
      replaceTable({ ...table, sessionExpiresAt: null, reservationId: null });
    });
  }

  function toggle(table: Table) {
    if (table.isActive && !confirm('میز غیرفعال و نشست آن بسته شود؟')) return;
    void action(async () => {
      replaceTable(await tablesAPI.update(table._id, { isActive: !table.isActive }));
      clearLink(table._id);
    });
  }

  const rows = tables.data.map(table => ({ table, status: tableStatus(table) }));
  const shown = rows.filter(row => filter === 'all' || row.status === filter);

  return (
    <section aria-labelledby="tables-title" className="space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="tables-title" className="text-2xl font-black sm:text-3xl">وضعیت میزها</h2>
          <p className="mt-1 text-sm text-stone-600">نشست‌های سفارش‌گیری و لینک اختصاصی هر میز</p>
        </div>
        <button className={dashboardAction} onClick={() => void tables.reload()}>به‌روزرسانی</button>
      </header>
      <dl className="grid grid-cols-3 gap-2">
        {states.map(status => {
          const Icon = statusIcons[status];
          return <Metric key={status} label={tableStatuses[status].label} icon={<Icon />}>{tables.loading || (tables.error && !rows.length) ? '—' : number(rows.filter(row => row.status === status).length)}</Metric>;
        })}
      </dl>
      <ErrorBanner message={error || tables.error} />
      {canEdit && (
        <form aria-label="مدیریت میز" onSubmit={submit} className="grid grid-cols-2 items-end gap-3 rounded-2xl border border-[#dedfd7] bg-[#fffefa] p-4 md:grid-cols-3">
          <Field label="شماره میز"><input className={inputClass} type="number" min="1" max="10000" required value={tableNumber} disabled={busy} onChange={event => setTableNumber(event.target.value)} /></Field>
          <Field label="ظرفیت"><input className={inputClass} type="number" min="1" max="20" required value={capacity} disabled={busy} onChange={event => setCapacity(event.target.value)} /></Field>
          <div className="col-span-2 flex flex-wrap gap-2 md:col-span-1">
            <button className={dashboardPrimary} disabled={busy}>{editing ? 'ذخیرهٔ میز' : 'افزودن میز'}</button>
            {editing && <button type="button" className={dashboardAction} disabled={busy} onClick={() => setEditing(null)}>انصراف</button>}
          </div>
        </form>
      )}
      <div className="flex flex-wrap gap-2" aria-label="فیلتر وضعیت میز">
        {(['all', ...states] as const).map(status => (
          <button key={status} type="button" aria-pressed={status === filter}
            className={status === filter ? dashboardPrimary : dashboardAction} onClick={() => setFilter(status)}>
            {status === 'all' ? 'همهٔ میزها' : tableStatuses[status].label}
          </button>
        ))}
      </div>
      {tables.loading ? <Notice>در حال دریافت میزها…</Notice>
        : shown.length === 0 ? !tables.error && <Notice>{rows.length ? 'میزی در این وضعیت وجود ندارد.' : 'میزی ثبت نشده است.'}</Notice>
        : <div className="grid grid-cols-1 items-start gap-3 md:grid-cols-2 xl:grid-cols-3">
          {shown.map(({ table, status }) => {
            const link = links[table._id];
            const validLink = status === 'open' && link && Date.parse(link.expiresAt) > Date.now() && Date.parse(link.expiresAt) === Date.parse(table.sessionExpiresAt!);
            const fixed = `${origin}/menu/${encodeURIComponent(slug)}?table=${encodeURIComponent(table.qrCode)}`;
            return (
              <article key={table._id} className="min-w-0 space-y-3 rounded-2xl border border-[#dedfd7] bg-white p-4 shadow-sm">
                <header className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-extrabold">میز {number(table.tableNumber)}</h3>
                    <p className="text-sm text-stone-600">ظرفیت {number(table.capacity)} نفر</p>
                  </div>
                  <Badge className={tableStatuses[status].tone}>{tableStatuses[status].label}</Badge>
                </header>
                {status === 'open' && table.sessionExpiresAt && <p className="text-sm text-stone-700">اعتبار تا {localDate.format(new Date(table.sessionExpiresAt!))}</p>}
                <div className="flex flex-wrap gap-2">
                  {status === 'open' ? <button className={dashboardAction} disabled={busy} onClick={() => close(table)}>میز خالی شد</button>
                    : canEdit && <button className={dashboardPrimary} disabled={busy || status === 'disabled'} onClick={() => open(table)}>شروع نشست</button>}
                  {canEdit && <button className={dashboardAction} aria-expanded={qr === table._id} onClick={() => setQR(qr === table._id ? null : table._id)}>QR ثابت</button>}
                  {canEdit && <>
                    <button className={dashboardAction} disabled={busy} onClick={() => { setEditing(table._id); setTableNumber(String(table.tableNumber)); setCapacity(String(table.capacity)); }}>ویرایش</button>
                    <button className={dashboardAction} disabled={busy} onClick={() => toggle(table)}>{table.isActive ? 'غیرفعال کردن' : 'فعال کردن'}</button>
                  </>}
                </div>
                {qr === table._id && origin && <div className="flex flex-wrap items-center gap-3 rounded-xl border border-stone-200 bg-white p-2">
                  <QRCodeSVG value={fixed} size={144} level="M" includeMargin />
                  <a className="text-sm font-bold text-[#16473a] underline" href={fixed} target="_blank" rel="noreferrer">باز کردن منوی ثابت</a>
                </div>}
                {validLink && <div className="space-y-2 rounded-xl bg-[#eaf4ed] p-3">
                  <Field label="لینک موقت (محرمانه؛ فقط برای مشتری این میز)">
                    <input dir="ltr" readOnly className={inputClass} value={link.url} onFocus={event => event.target.select()} />
                  </Field>
                  <div className="inline-block rounded-xl bg-white"><QRCodeSVG value={link.url} size={144} level="M" includeMargin /></div>
                </div>}
                {canEdit && status === 'open' && !validLink && <Notice>لینک موقت فقط در صفحه‌ای که نشست را شروع کرده نگه‌داری می‌شود.</Notice>}
              </article>
            );
          })}
        </div>}
    </section>
  );
}
