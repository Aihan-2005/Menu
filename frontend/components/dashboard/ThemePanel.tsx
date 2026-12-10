'use client';

import { useRef, useState, type FormEvent } from 'react';
import { restaurantsAPI } from '@/lib/api/restaurantsAPI';
import { messageOf } from '@/lib/api';
import { safeBrandColor } from '@/lib/menuRules';
import type { ManagedRestaurant, Theme } from '@/types';
import { Panel, Field, ErrorBanner, Notice, inputClass, price } from '@/components/phase1/ui';
import { dashboardPrimary } from './dashboardUI';

export default function ThemePanel({ restaurant, onSaved }: { restaurant: ManagedRestaurant; onSaved: (restaurant: ManagedRestaurant) => void }) {
  const [theme, setTheme] = useState<Theme>(restaurant.theme);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const lock = useRef(false);

  function change(patch: Partial<Theme>) {
    setSaved(false);
    setTheme(previous => ({ ...previous, ...patch }));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    setSaved(false);
    try {
      const updated = await restaurantsAPI.updateTheme(theme);
      setTheme(updated.theme);
      onSaved(updated);
      setSaved(true);
    } catch (error) { setError(messageOf(error)); }
    finally { lock.current = false; setBusy(false); }
  }

  return <div className="grid items-start gap-4 lg:grid-cols-2">
    <Panel title="ظاهر منو">
      <ErrorBanner message={error} />
      {saved && <Notice>ظاهر منو ذخیره شد.</Notice>}
      <form onSubmit={submit} className="space-y-4">
        <Field label="عنوان منو"><input className={inputClass} value={theme.title ?? ''} placeholder={restaurant.name} maxLength={100} disabled={busy} onChange={event => change({ title: event.target.value })} /></Field>
        <Field label="متن خوشامدگویی"><textarea className={inputClass} value={theme.subtitle ?? ''} maxLength={180} rows={2} disabled={busy} onChange={event => change({ subtitle: event.target.value })} /></Field>
        <Field label="قالب"><select className={inputClass} value={theme.template} disabled={busy} onChange={event => change({ template: event.target.value as Theme['template'] })}>
          <option value="cafe-minimal">کارت‌های کافه</option><option value="restaurant-classic">ردیف‌های رستوران</option>
        </select></Field>
        <div className="grid grid-cols-3 gap-2">
          <Field label="رنگ هدر"><input className="h-11 w-full rounded border" type="color" value={theme.primaryColor} disabled={busy} onChange={event => change({ primaryColor: event.target.value })} /></Field>
          <Field label="رنگ پس‌زمینه"><input className="h-11 w-full rounded border" type="color" value={theme.backgroundColor ?? '#f6f3eb'} disabled={busy} onChange={event => change({ backgroundColor: event.target.value })} /></Field>
          <Field label="رنگ دکمه‌ها"><input className="h-11 w-full rounded border" type="color" value={theme.accentColor ?? '#24483a'} disabled={busy} onChange={event => change({ accentColor: event.target.value })} /></Field>
        </div>
        <label className="flex items-center gap-2"><input type="checkbox" checked={theme.showImages !== false} disabled={busy} onChange={event => change({ showImages: event.target.checked })} /> نمایش عکس محصولات</label>
        <button className={dashboardPrimary} disabled={busy}>ذخیره ظاهر</button>
      </form>
    </Panel>
    <Panel title="پیش‌نمایش ظاهر">
      <div className="overflow-hidden rounded-2xl border" style={safeBrandColor(theme.backgroundColor ?? '#f6f3eb')}>
        <header className="break-words p-5" style={safeBrandColor(theme.primaryColor)}>
          <p className="text-xl font-extrabold">{theme.title || restaurant.name}</p>
          {theme.subtitle && <p className="mt-1 text-sm">{theme.subtitle}</p>}
        </header>
        <div className={`grid gap-2 p-3 ${theme.template === 'cafe-minimal' ? 'grid-cols-2' : 'grid-cols-1'}`}>
          {['اسپرسو', 'کیک شکلاتی'].map(name => <div key={name} className="min-w-0 rounded-xl bg-white p-2 text-sm text-stone-900 sm:p-3">
            {theme.showImages !== false && <div aria-hidden="true" className="mb-2 h-10 rounded-lg bg-stone-100" />}
            <strong>{name}</strong><p className="my-2">{price(120000)}</p>
            <span className="inline-block rounded-lg px-2 py-1" style={safeBrandColor(theme.accentColor ?? '#24483a')}>افزودن</span>
          </div>)}
        </div>
      </div>
    </Panel>
  </div>;
}
