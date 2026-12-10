'use client';
import { useRef, useState, type FormEvent } from 'react';
import { useResource } from '@/hooks/useResource';
import { productsAPI } from '@/lib/api/productsAPI';
import { messageOf } from '@/lib/api';
import { categories } from '@/lib/menuRules';
import type { Product } from '@/types';
import { Panel, Field, ErrorBanner, Notice, inputClass, buttonClass, secondaryClass, price } from '@/components/phase1/ui';
const blank = { name: '', description: '', category: 'drinks' as Product['category'], price: '', imageUrl: '', isAvailable: true };
export default function ProductsPanel() {
  const products = useResource(productsAPI.getAll, []);
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const lock = useRef(false);
  const reset = () => { setEditing(null); setForm(blank); };
  async function action(work: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError('');
    try { await work(); await products.reload(); }
    catch (e) { setError(messageOf(e)); }
    finally { lock.current = false; setBusy(false); }
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    const value = Number(form.price);
    if (!form.price.trim() || !Number.isInteger(value) || value < 0 || value > 1e9) { setError('قیمت باید عدد صحیح بین صفر و یک میلیارد تومان باشد.'); return; }
    if (form.imageUrl && !form.imageUrl.startsWith('https://')) { setError('آدرس تصویر باید با https:// شروع شود.'); return; }
    const payload = { ...form, name: form.name.trim(), description: form.description.trim(), price: value, imageUrl: form.imageUrl.trim() };
    void action(async () => { if (editing) await productsAPI.update(editing, payload); else await productsAPI.create(payload); reset(); });
  }
  const visible = products.data.filter(p => `${p.name} ${p.description}`.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()));
  return <Panel title="مدیریت محصولات">
    <ErrorBanner message={error || products.error}/>
    <form onSubmit={submit} className="grid gap-3 md:grid-cols-2 mb-5">
      <Field label="نام"><input className={inputClass} required maxLength={100} disabled={busy} value={form.name} onChange={e => setForm({...form,name:e.target.value})}/></Field>
      <Field label="دسته‌بندی"><select className={inputClass} disabled={busy} value={form.category} onChange={e => setForm({...form,category:e.target.value as Product['category']})}>{Object.entries(categories).map(([v,l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
      <Field label="توضیحات"><textarea className={inputClass} required maxLength={500} disabled={busy} value={form.description} onChange={e => setForm({...form,description:e.target.value})}/></Field>
      <Field label="قیمت (تومان)"><input className={inputClass} type="number" min="0" max="1000000000" step="1" required disabled={busy} value={form.price} onChange={e => setForm({...form,price:e.target.value})}/></Field>
      <Field label="لینک HTTPS تصویر (اختیاری)"><input className={inputClass} type="url" dir="ltr" maxLength={2048} disabled={busy} value={form.imageUrl} onChange={e => setForm({...form,imageUrl:e.target.value})}/></Field>
      <label className="flex items-center gap-2"><input type="checkbox" checked={form.isAvailable} disabled={busy} onChange={e => setForm({...form,isAvailable:e.target.checked})}/> موجود در منو</label>
      <div className="flex gap-2"><button className={buttonClass} disabled={busy}>{busy ? 'در حال ذخیره…' : editing ? 'ذخیره تغییرات' : 'افزودن محصول'}</button>{editing && <button type="button" className={secondaryClass} disabled={busy} onClick={reset}>انصراف</button>}</div>
    </form>
    <Field label="جست‌وجوی محصولات"><input className={inputClass} value={search} onChange={e => setSearch(e.target.value)}/></Field>
    {products.loading ? <Notice>در حال دریافت محصولات…</Notice> : !visible.length && !products.error ? <Notice>محصولی یافت نشد.</Notice> : <div className="divide-y">{visible.map(p => <div key={p._id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div className="min-w-0 break-words"><strong>{p.name}</strong><p className="text-sm text-stone-600">{categories[p.category]} · {price(p.price)} · {p.isAvailable?'موجود':'ناموجود'}</p></div><div className="flex flex-wrap gap-2">
      <button className={secondaryClass} disabled={busy} onClick={() => {setEditing(p._id);setForm({name:p.name,description:p.description,category:p.category,price:String(p.price),imageUrl:p.imageUrl??'',isAvailable:p.isAvailable});}}>ویرایش</button>
      <button className={secondaryClass} disabled={busy} onClick={() => void action(async () => {await productsAPI.update(p._id,{isAvailable:!p.isAvailable});if(editing===p._id)reset();})}>{p.isAvailable?'ناموجود کردن':'موجود کردن'}</button>
      <button className={`${secondaryClass} text-red-700`} disabled={busy} onClick={() => {if(confirm(`محصول «${p.name}» بایگانی شود؟`)) void action(async()=>{await productsAPI.delete(p._id);if(editing===p._id)reset();});}}>بایگانی</button>
    </div></div>)}</div>}
    <button className={`${secondaryClass} mt-3`} disabled={busy} onClick={() => void products.reload()}>بروزرسانی فهرست</button>
  </Panel>;
}
