'use client';
import { useRef, useState, type FormEvent } from 'react';
import { useResource } from '@/hooks/useResource';
import { productsAPI } from '@/lib/api/productsAPI';
import { messageOf } from '@/lib/api';
import { normalizePrice, prepareProductImage } from '@/lib/productImage';
import { categories } from '@/lib/menuRules';
import type { Product } from '@/types';
import { Panel, Field, ErrorBanner, Notice, inputClass, buttonClass, secondaryClass, price } from '@/components/phase1/ui';
const blank = { name: '', description: '', category: 'drinks' as Product['category'], price: '', imageUrl: '', isAvailable: true };
export default function ProductsPanel() {
  const products = useResource(productsAPI.getAll, []);
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState<string | null>(null);
  const [imageUpload, setImageUpload] = useState<string | null | undefined>();
  const [hasUpload, setHasUpload] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [fileVersion, setFileVersion] = useState(0);
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const lock = useRef(false);
  const reset = () => {
    setEditing(null); setForm(blank); setImageUpload(undefined); setHasUpload(false); setFileVersion(value => value + 1);
  };
  async function pickImage(file?: File) {
    if (!file) return;
    setPreparing(true);
    setError('');
    try {
      setImageUpload(await prepareProductImage(file));
      setForm(old => ({ ...old, imageUrl: '' }));
    } catch (error) {
      setError(error instanceof Error ? error.message : 'بارگذاری تصویر انجام نشد.');
    } finally {
      setPreparing(false);
    }
  }
  async function action(work: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError('');
    try { await work(); await products.reload(); }
    catch (e) { setError(messageOf(e)); }
    finally { lock.current = false; setBusy(false); }
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    if (preparing) return;
    const digits = normalizePrice(form.price);
    const value = Number(digits);
    if (!/^\d+$/.test(digits) || !Number.isInteger(value) || value < 0 || value > 1e9) { setError('قیمت باید عدد صحیح بین صفر و یک میلیارد تومان باشد.'); return; }
    if (form.imageUrl && !form.imageUrl.startsWith('https://')) { setError('آدرس تصویر باید با https:// شروع شود.'); return; }
    const payload = { ...form, name: form.name.trim(), description: form.description.trim(), price: value, imageUrl: form.imageUrl.trim(), imageUpload };
    void action(async () => { if (editing) await productsAPI.update(editing, payload); else await productsAPI.create(payload); reset(); });
  }
  const visible = products.data.filter(p => `${p.name} ${p.description}`.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()));
  return <Panel title="مدیریت محصولات">
    <ErrorBanner message={error || products.error}/>
    <form onSubmit={submit} className="grid gap-3 md:grid-cols-2 mb-5">
      <Field label="نام"><input className={inputClass} required maxLength={100} disabled={busy || preparing} value={form.name} onChange={e => setForm({...form,name:e.target.value})}/></Field>
      <Field label="دسته‌بندی"><select className={inputClass} disabled={busy || preparing} value={form.category} onChange={e => setForm({...form,category:e.target.value as Product['category']})}>{Object.entries(categories).map(([v,l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
      <Field label="توضیحات"><textarea className={inputClass} required maxLength={500} disabled={busy || preparing} value={form.description} onChange={e => setForm({...form,description:e.target.value})}/></Field>
      <Field label="قیمت (تومان)"><input className={inputClass} type="text" inputMode="numeric" dir="ltr" maxLength={20} placeholder="مثلاً ۱۲۵٬۰۰۰" required disabled={busy || preparing} value={form.price} onChange={e => setForm({...form,price:e.target.value})}/></Field>
      <Field label="لینک HTTPS تصویر (اختیاری)"><input className={inputClass} type="url" dir="ltr" maxLength={2048} disabled={busy || preparing} value={form.imageUrl} onChange={e => { setForm({...form,imageUrl:e.target.value}); if (e.target.value) setImageUpload(null); }}/></Field>
      <div className="space-y-2">
        <Field label="آپلود عکس محصول">
          <input key={fileVersion} className={inputClass} type="file" accept="image/jpeg,image/png,image/webp" disabled={busy || preparing} onChange={event => void pickImage(event.target.files?.[0])} />
        </Field>
        {preparing && <Notice>در حال آماده‌سازی عکس…</Notice>}
        {imageUpload && <img src={imageUpload} alt="پیش‌نمایش عکس محصول" className="h-24 w-32 rounded-xl object-cover" />}
        {(imageUpload || (hasUpload && imageUpload !== null)) && (
          <button type="button" className={secondaryClass} disabled={busy || preparing} onClick={() => { setImageUpload(null); setFileVersion(value => value + 1); }}>حذف عکس آپلودشده</button>
        )}
      </div>
      <label className="flex items-center gap-2"><input type="checkbox" checked={form.isAvailable} disabled={busy || preparing} onChange={e => setForm({...form,isAvailable:e.target.checked})}/> موجود در منو</label>
      <div className="flex gap-2"><button className={buttonClass} disabled={busy || preparing}>{busy ? 'در حال ذخیره…' : editing ? 'ذخیره تغییرات' : 'افزودن محصول'}</button>{editing && <button type="button" className={secondaryClass} disabled={busy || preparing} onClick={reset}>انصراف</button>}</div>
    </form>
    <Field label="جست‌وجوی محصولات"><input className={inputClass} value={search} onChange={e => setSearch(e.target.value)}/></Field>
    {products.loading ? <Notice>در حال دریافت محصولات…</Notice> : !visible.length && !products.error ? <Notice>محصولی یافت نشد.</Notice> : <div className="divide-y">{visible.map(p => <div key={p._id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div className="min-w-0 break-words"><strong>{p.name}</strong><p className="text-sm text-stone-600">{categories[p.category]} · {price(p.price)} · {p.isAvailable?'موجود':'ناموجود'}</p></div><div className="flex flex-wrap gap-2">
      <button className={secondaryClass} disabled={busy || preparing} onClick={() => {setEditing(p._id);setImageUpload(undefined);setHasUpload(!!p.hasUploadedImage);setFileVersion(value => value + 1);setForm({name:p.name,description:p.description,category:p.category,price:String(p.price),imageUrl:p.imageUrl??'',isAvailable:p.isAvailable});}}>ویرایش</button>
      <button className={secondaryClass} disabled={busy || preparing} onClick={() => void action(async () => {await productsAPI.update(p._id,{isAvailable:!p.isAvailable});if(editing===p._id)reset();})}>{p.isAvailable?'ناموجود کردن':'موجود کردن'}</button>
      <button className={`${secondaryClass} text-red-700`} disabled={busy || preparing} onClick={() => {if(confirm(`محصول «${p.name}» بایگانی شود؟`)) void action(async()=>{await productsAPI.delete(p._id);if(editing===p._id)reset();});}}>بایگانی</button>
    </div></div>)}</div>}
    <button className={`${secondaryClass} mt-3`} disabled={busy || preparing} onClick={() => void products.reload()}>بروزرسانی فهرست</button>
  </Panel>;
}
