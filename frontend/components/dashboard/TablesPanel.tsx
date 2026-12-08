'use client';
import { useRef, useState, useEffect, type FormEvent } from 'react';
import { useResource } from '@/hooks/useResource';
import { tablesAPI } from '@/lib/api/tablesAPI';
import { messageOf } from '@/lib/api';
import type { Table } from '@/types';
import { QRCodeSVG } from 'qrcode.react';
import { Panel, Field, ErrorBanner, Notice, inputClass, buttonClass, secondaryClass } from '@/components/phase1/ui';
export default function TablesPanel({ slug, canEdit }: { slug:string;canEdit:boolean }) {
  const tables = useResource(tablesAPI.getAll, [], 15000);
  const [number, setNumber] = useState('1'), [capacity,setCapacity] = useState('4');
  const [editing,setEditing] = useState<string|null>(null);
  const [links,setLinks] = useState<Record<string,{url:string;expiresAt:string}>>({});
  const [origin,setOrigin] = useState('');
  const [qr,setQR] = useState<string|null>(null);
  const [busy,setBusy] = useState(false), [error,setError] = useState('');
  const lock = useRef(false);
  useEffect(() => {setOrigin(window.location.origin);},[]);
  const clear = (id:string) => setLinks(old => {const next={...old};delete next[id];return next;});
  async function action(work:()=>Promise<void>) {if(lock.current)return;lock.current=true;setBusy(true);setError('');try{await work();await tables.reload();}catch(e){setError(messageOf(e));}finally{lock.current=false;setBusy(false);}}
  function submit(e:FormEvent){e.preventDefault();const n=Number(number),c=Number(capacity);if(!Number.isInteger(n)||n<1||n>10000||!Number.isInteger(c)||c<1||c>20){setError('شماره و ظرفیت میز معتبر نیست.');return;}void action(async()=>{if(editing){await tablesAPI.update(editing,{tableNumber:n,capacity:c});}else{await tablesAPI.create({tableNumber:n,capacity:c});setNumber(String(Math.min(n+1,10000)));}setEditing(null);});}
  function open(t:Table){void action(async()=>{const r=await tablesAPI.openSession(t._id);const url=`${window.location.origin}/menu/${encodeURIComponent(slug)}?table=${encodeURIComponent(r.qrCode)}#session=${encodeURIComponent(r.token)}`;setLinks(old=>({...old,[t._id]:{url,expiresAt:r.expiresAt}}));});}
  function close(t:Table){if(!confirm('نشست میز بسته شود؟ لینک موقت دیگر معتبر نخواهد بود.'))return;void action(async()=>{await tablesAPI.closeSession(t._id);clear(t._id);});}
  return <Panel title="میزها و نشست سفارش‌گیری"><ErrorBanner message={error||tables.error}/>
    {canEdit && <form onSubmit={submit} className="grid gap-3 md:grid-cols-3 items-end mb-4"><Field label="شماره میز"><input className={inputClass} type="number" min="1" max="10000" step="1" required value={number} disabled={busy} onChange={e=>setNumber(e.target.value)}/></Field><Field label="ظرفیت"><input className={inputClass} type="number" min="1" max="20" step="1" required value={capacity} disabled={busy} onChange={e=>setCapacity(e.target.value)}/></Field><div className="flex gap-2"><button className={buttonClass} disabled={busy}>{editing?'ذخیره':'افزودن میز'}</button>{editing&&<button type="button" className={secondaryClass} disabled={busy} onClick={()=>setEditing(null)}>انصراف</button>}</div></form>}
    {tables.loading ? <Notice>در حال دریافت میزها…</Notice> : !tables.data.length&&!tables.error ? <Notice>میزی ثبت نشده است.</Notice> : <div className="space-y-3">{tables.data.map(t=>{const active=t.isActive&&!!t.sessionExpiresAt&&Date.parse(t.sessionExpiresAt)>Date.now();const link=links[t._id];const validLink=active&&link&&Date.parse(link.expiresAt)===Date.parse(t.sessionExpiresAt!);const fixed=`${origin}/menu/${encodeURIComponent(slug)}?table=${encodeURIComponent(t.qrCode)}`;return <article key={t._id} className="border rounded-xl p-3 space-y-3"><div className="flex flex-wrap items-center gap-3"><strong>میز {t.tableNumber}</strong><span className="text-sm">ظرفیت {t.capacity} · {!t.isActive?'غیرفعال':active?'نشست باز':'بدون نشست'}</span><button className={secondaryClass} disabled={busy||!t.isActive||active} onClick={()=>open(t)}>شروع نشست</button><button className={secondaryClass} disabled={busy||!active} onClick={()=>close(t)}>پایان نشست</button><button className={secondaryClass} onClick={()=>setQR(qr===t._id?null:t._id)}>QR ثابت</button>{canEdit&&<><button className={secondaryClass} disabled={busy} onClick={()=>{setEditing(t._id);setNumber(String(t.tableNumber));setCapacity(String(t.capacity));}}>ویرایش</button><button className={secondaryClass} disabled={busy} onClick={()=>{if(t.isActive&&!confirm('میز غیرفعال و نشست آن بسته شود؟'))return;void action(async()=>{await tablesAPI.update(t._id,{isActive:!t.isActive});clear(t._id);});}}>{t.isActive?'غیرفعال کردن':'فعال کردن'}</button></>}</div>
      {qr===t._id&&origin&&<div className="flex flex-wrap gap-4 items-center"><div className="bg-white p-2"><QRCodeSVG value={fixed} size={160} level="M"/></div><a className="underline" href={fixed} target="_blank" rel="noreferrer">باز کردن منوی ثابت</a></div>}
      {active&&<p className="text-xs text-stone-500">اعتبار تا {new Date(t.sessionExpiresAt!).toLocaleString('fa-IR')}</p>}
      {validLink&&<><Field label="لینک موقت (محرمانه؛ فقط برای مشتری این میز)"><input dir="ltr" readOnly className={inputClass} value={link.url} onFocus={e=>e.target.select()}/></Field><div className="inline-block bg-white p-2"><QRCodeSVG value={link.url} size={160} level="M"/></div><p className="text-xs">این لینک فقط در همین صفحه نگه‌داری می‌شود.</p></>}
      {active&&!validLink&&<Notice>لینک نشست قبلاً ایجاد شده و سرور فقط هش آن را نگه می‌دارد. اگر لینک در دسترس نیست، پس از هماهنگی با مشتری نشست را ببندید و نشست جدید بسازید.</Notice>}
    </article>;})}</div>}
    <button className={`${secondaryClass} mt-3`} onClick={()=>void tables.reload()}>بروزرسانی</button>
  </Panel>;
}
