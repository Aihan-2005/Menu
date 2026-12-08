'use client';
import { useRef, useState, type FormEvent } from 'react';
import { restaurantsAPI } from '@/lib/api/restaurantsAPI';
import { messageOf } from '@/lib/api';
import { safeBrandColor } from '@/lib/menuRules';
import type { ManagedRestaurant, Theme } from '@/types';
import { Panel, Field, ErrorBanner, Notice, inputClass, buttonClass, price } from '@/components/phase1/ui';
export default function ThemePanel({restaurant,onSaved}:{restaurant:ManagedRestaurant;onSaved:(r:ManagedRestaurant)=>void}){
 const [theme,setTheme]=useState<Theme>(restaurant.theme);const [busy,setBusy]=useState(false),[error,setError]=useState(''),[saved,setSaved]=useState(false);const lock=useRef(false);
 async function submit(e:FormEvent){e.preventDefault();if(lock.current)return;lock.current=true;setBusy(true);setError('');setSaved(false);try{const r=await restaurantsAPI.updateTheme(theme);setTheme(r.theme);onSaved(r);setSaved(true);}catch(e){setError(messageOf(e));}finally{lock.current=false;setBusy(false);}}
 return <Panel title="ظاهر منو"><ErrorBanner message={error}/>{saved&&<Notice>تنظیمات ذخیره شد.</Notice>}<form onSubmit={submit} className="space-y-3"><Field label="قالب"><select className={inputClass} value={theme.template} disabled={busy} onChange={e=>{setSaved(false);setTheme({...theme,template:e.target.value as Theme['template']});}}><option value="cafe-minimal">کافه مینیمال</option><option value="restaurant-classic">رستوران کلاسیک</option></select></Field><Field label="رنگ برند"><input className="h-12 w-full rounded border" type="color" disabled={busy} value={theme.primaryColor} onChange={e=>{setSaved(false);setTheme({...theme,primaryColor:e.target.value});}}/></Field><div className="rounded-2xl overflow-hidden border"><div className="p-4 font-bold" style={safeBrandColor(theme.primaryColor)}>{restaurant.name}</div><div className={`p-3 grid gap-2 ${theme.template==='cafe-minimal'?'grid-cols-2':'grid-cols-1'}`}>{['محصول نمونه ۱','محصول نمونه ۲'].map(n=><div key={n} className="border rounded-xl p-3 text-sm">{n}<p>{price(120000)}</p></div>)}</div><p className="px-3 pb-3 text-xs text-stone-500">پیش‌نمایش با داده نمونه</p></div><button className={buttonClass} disabled={busy}>ذخیره ظاهر</button></form></Panel>;
}
