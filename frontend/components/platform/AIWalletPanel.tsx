'use client';

import { useCallback, useRef, useState, type FormEvent } from 'react';
import { superAdminAPI, type AIWallet } from '@/lib/api/superAdminAPI';
import { useResource } from '@/hooks/useResource';
import { messageOf } from '@/lib/api';
import { normalizePrice } from '@/lib/productImage';
import { newRequestKey } from '@/lib/menuRules';
import { ErrorBanner, Field, inputClass, Notice, Panel } from '@/components/phase1/ui';
import { dashboardAction, dashboardPrimary, localDate, number } from '@/components/dashboard/dashboardUI';

const labels = { topup: 'شارژ', menu: 'چت مشتری', analytics: 'تحلیل مدیریت', refund: 'بازگشت اعتبار' };

export default function AIWalletPanel({ id, name }: { id: string; name: string }) {
  const load = useCallback(() => superAdminAPI.wallet(id), [id]);
  const wallet = useResource<AIWallet | null>(load, null);
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const pending = useRef<{ amount: number; key: string } | null>(null);

  async function action(work: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    setNotice('');
    try { await work(); await wallet.reload(); }
    catch (error) { setError(messageOf(error)); }
    finally { setBusy(false); lock.current = false; }
  }

  function charge(event: FormEvent) {
    event.preventDefault();
    const digits = normalizePrice(amount);
    const value = Number(digits);
    if (!/^\d+$/.test(digits) || value < 1 || value > 100_000) {
      setError('مقدار شارژ باید عدد صحیح بین ۱ تا ۱۰۰٬۰۰۰ باشد.');
      return;
    }
    void action(async () => {
      const request = pending.current?.amount === value ? pending.current : { amount: value, key: newRequestKey() };
      pending.current = request;
      await superAdminAPI.topUp(id, value, request.key);
      pending.current = null;
      setAmount('');
      setNotice('اعتبار مجموعه شارژ شد.');
    });
  }

  const data = wallet.data;
  return (
    <Panel title={`اعتبار هوش مصنوعی · ${name}`}>
      <div className="space-y-4">
        <ErrorBanner message={error || wallet.error} />
        {notice && <Notice>{notice}</Notice>}
        {wallet.loading ? <Notice>در حال دریافت کیف اعتبار…</Notice> : !data ? (
          <button type="button" className={dashboardAction} onClick={() => void wallet.reload()}>تلاش مجدد</button>
        ) : <>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#eaf4ed] p-4">
            <p className="font-extrabold text-[#16473a]">موجودی · {number(data.account.balance ?? 0)} اعتبار</p>
            <p className="text-sm">چت مشتری {number(data.costs.menu)} · تحلیل مدیریت {number(data.costs.analytics)} اعتبار</p>
          </div>
          {!data.configured && <Notice>کلید ارائه‌دهندهٔ AI هنوز روی سرور تنظیم نشده است.</Notice>}
          <div className="flex flex-wrap gap-2">
            <button type="button" className={dashboardAction} disabled={busy} aria-pressed={!!data.account.menuEnabled}
              onClick={() => void action(async () => { await superAdminAPI.setAI(id, {
                menuEnabled: !data.account.menuEnabled,
              }); })}>چت مشتری · {data.account.menuEnabled ? 'فعال' : 'غیرفعال'}</button>
            <button type="button" className={dashboardAction} disabled={busy} aria-pressed={!!data.account.analyticsEnabled}
              onClick={() => void action(async () => { await superAdminAPI.setAI(id, {
                analyticsEnabled: !data.account.analyticsEnabled,
              }); })}>تحلیل مدیریت · {data.account.analyticsEnabled ? 'فعال' : 'غیرفعال'}</button>
          </div>
          <form onSubmit={charge} className="flex flex-wrap items-end gap-2">
            <Field label="مقدار شارژ"><input className={inputClass} type="text" inputMode="numeric" required maxLength={10} value={amount} disabled={busy} onChange={event => setAmount(event.target.value)} /></Field>
            <button className={dashboardPrimary} disabled={busy}>شارژ اعتبار</button>
            <button type="button" className={dashboardAction} disabled={busy} onClick={() => void wallet.reload()}>به‌روزرسانی</button>
          </form>
          <section>
            <h3 className="mb-2 font-bold">آخرین گردش‌های اعتبار</h3>
            {!data.entries.length ? <Notice>هنوز گردشی ثبت نشده است.</Notice> : <ul className="divide-y divide-stone-200">
              {data.entries.map(entry => <li key={entry._id} className="flex flex-wrap justify-between gap-2 py-2 text-sm">
                <span>{labels[entry.kind]}</span><time dateTime={entry.createdAt}>{localDate.format(new Date(entry.createdAt))}</time><bdi className="font-bold">{entry.delta > 0 ? '+' : ''}{number(entry.delta)}</bdi>
              </li>)}
            </ul>}
          </section>
        </>}
      </div>
    </Panel>
  );
}
