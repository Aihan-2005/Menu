'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Order, Product, Restaurant } from '@/types';
import { publicAPI } from '@/lib/api/publicAPI';
import { messageOf, statusOf } from '@/lib/api';
import { useResource } from '@/hooks/useResource';
import { categories, changeCart, MAX_LINES, newRequestKey, orderLabels, parsePending, safeBrandColor, storage, type PendingOrder } from '@/lib/menuRules';
import { ErrorBanner, Notice, price, buttonClass, secondaryClass, inputClass } from '@/components/phase1/ui';
import ProductTile from './ProductTile';
export default function CustomerMenu({slug,code,token}:{slug:string;code:string;token:string}){
 const fetchMenu=useCallback(()=>publicAPI.menu(slug),[slug]);
 const menu=useResource<{restaurant:Restaurant;products:Product[]}|null>(fetchMenu,null,0,false);
 const [cart,setCart]=useState<Record<string,number>>({});const [search,setSearch]=useState('');
 const [orders,setOrders]=useState<Order[]>([]);const [session,setSession]=useState<'none'|'checking'|'valid'|'invalid'|'network'>(code&&token?'checking':'none');
 const [sessionError,setSessionError]=useState(''),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const [busy,setBusy]=useState(false),[pending,setPending]=useState<PendingOrder|null>(null),[ready,setReady]=useState(false);
 const inFlight=useRef(false),mounted=useRef(false),polling=useRef<number|null>(null),revision=useRef(0);
 const pendingKey=`smartmenu-pending:${slug}:${code}:${token}`;
 const refreshOrders=useCallback(async()=>{
  if(!code||!token||polling.current!==null||inFlight.current)return;
  const current=++revision.current;polling.current=current;
  try{const data=await publicAPI.orders(slug,code,token);if(mounted.current&&current===revision.current){setOrders(data);setSession('valid');setSessionError('');}}
  catch(e){if(mounted.current&&current===revision.current){const status=statusOf(e);setSession(status===401||status===403||status===404?'invalid':'network');setSessionError(messageOf(e));if(status===401||status===403||status===404)setOrders([]);}}
  finally{if(polling.current===current)polling.current=null;}
 },[slug,code,token]);
 useEffect(()=>{mounted.current=true;const recovered=token?parsePending(storage.get(pendingKey)):null;setPending(recovered);if(recovered)setCart(Object.fromEntries(recovered.items.map(i=>[i.productId,i.quantity])));setReady(true);void refreshOrders();const timer=window.setInterval(()=>{if(!document.hidden)void refreshOrders();},10000);return()=>{mounted.current=false;revision.current++;polling.current=null;clearInterval(timer);};},[pendingKey,token,refreshOrders]);
 const products=menu.data?.products??[];
 const restaurant=menu.data?.restaurant;
 const cartItems=Object.entries(cart).map(([productId,quantity])=>({productId,quantity}));
 const unavailable=cartItems.some(i=>!products.some(p=>p._id===i.productId&&p.isAvailable));
 const total=cartItems.reduce((sum,i)=>sum+(products.find(p=>p._id===i.productId)?.price??0)*i.quantity,0);
 function change(id:string,delta:number){if(inFlight.current||pending||!ready||!token)return;setCart(old=>changeCart(old,id,delta));setNotice('');}
 async function submit(){
  if(inFlight.current||session!=='valid'||!ready||!!menu.error||(!pending&&(!cartItems.length||unavailable)))return;
  inFlight.current=true;revision.current++;polling.current=null;setBusy(true);setError('');setNotice('');let draft=pending;
  try{
   if(!draft){draft={key:newRequestKey(),items:cartItems};if(!storage.set(pendingKey,JSON.stringify(draft)))throw new Error('ذخیره امن وضعیت سفارش در مرورگر ممکن نیست. لطفاً از گارسون کمک بگیرید.');setPending(draft);}
   const order=await publicAPI.create(slug,code,token,draft.key,draft.items);
   storage.remove(pendingKey);
   if(mounted.current){setPending(null);setCart({});setOrders(old=>[order,...old.filter(o=>o._id!==order._id)]);setNotice('سفارش ثبت شد.');}
  }catch(e){if(mounted.current){const status=statusOf(e);setError(messageOf(e));if(status===401||status===403||status===404){setSession('invalid');setOrders([]);}if(status===400){storage.remove(pendingKey);setPending(null);void menu.reload();}}}
  finally{inFlight.current=false;if(mounted.current){setBusy(false);void refreshOrders();}}
 }
 const matching=products.filter(p=>`${p.name} ${p.description}`.toLowerCase().includes(search.trim().toLowerCase()));
 return <main dir="rtl" className="min-h-screen bg-stone-100 text-stone-900"><header className="p-8" style={safeBrandColor(restaurant?.theme?.primaryColor)}><div className="mx-auto max-w-4xl"><p className="text-sm opacity-90">منوی دیجیتال</p><h1 className="break-words text-3xl font-bold">{restaurant?.name??'منو'}</h1></div></header><div className="mx-auto max-w-4xl space-y-5 p-4 pb-24"><ErrorBanner message={menu.error}/>{menu.loading?<Notice>در حال دریافت منو…</Notice>:!restaurant?<button className={secondaryClass} onClick={()=>void menu.reload()}>تلاش مجدد</button>:<>
 {session==='none'&&<Notice>مشاهده منو آزاد است. برای سفارش، QR موقت یا لینک نشست را از گارسون دریافت کنید.</Notice>}
 {session==='checking'&&<Notice>در حال بررسی نشست میز…</Notice>}
 {session==='invalid'&&<Notice>نشست میز معتبر نیست. برای سفارش از گارسون لینک جدید بگیرید.</Notice>}
 {session==='network'&&<Notice>اعتبار نشست فعلاً قابل بررسی نیست. سفارش جدید ثبت نمی‌شود.</Notice>}
 <ErrorBanner message={sessionError}/>{token&&session!=='valid'&&<button className={secondaryClass} onClick={()=>void refreshOrders()}>بررسی مجدد نشست</button>}
 <div className="flex items-center gap-2"><input aria-label="جست‌وجوی منو" placeholder="جست‌وجوی غذا یا نوشیدنی" className={`${inputClass} min-w-0`} value={search} onChange={e=>setSearch(e.target.value)}/><button className={`${secondaryClass} whitespace-nowrap`} onClick={()=>void menu.reload()}>بروزرسانی</button></div>
 {!matching.length&&<Notice>{products.length?'محصولی مطابق جست‌وجو یافت نشد.':'در حال حاضر محصولی موجود نیست.'}</Notice>}
 {Object.entries(categories).map(([category,label])=>{const list=matching.filter(p=>p.category===category);return list.length?<section key={category}><h2 className="mb-3 text-lg font-bold">{label}</h2><div className={`grid grid-cols-1 gap-3 ${restaurant.theme.template==='cafe-minimal'?'sm:grid-cols-2':''}`}>{list.map(p=><ProductTile key={p._id} product={p} count={cart[p._id]??0} canOrder={session==='valid'&&ready&&!menu.error&&!pending&&!busy} maxReached={!cart[p._id]&&cartItems.length>=MAX_LINES} onChange={n=>change(p._id,n)} classic={restaurant.theme.template==='restaurant-classic'}/>)}</div></section>:null;})}
 {token&&(cartItems.length>0||pending)&&<section className="sticky bottom-2 rounded-2xl border bg-white p-4 shadow-lg space-y-2"><h2 className="font-bold">سبد سفارش</h2>{cartItems.map(i=><div key={i.productId} className="flex justify-between gap-2 text-sm"><span className="min-w-0 break-words">{products.find(p=>p._id===i.productId)?.name??'محصول دیگر در منو نیست'} × {i.quantity}</span>{!pending&&!busy&&<button className="shrink-0 underline" onClick={()=>change(i.productId,-i.quantity)}>حذف</button>}</div>)}{pending?<Notice>نتیجه ارسال قبلی هنوز قطعی نیست. برای جلوگیری از سفارش تکراری همان سفارش را دوباره بررسی کنید. اگر نشست بسته شده، از گارسون پیگیری کنید.</Notice>:<p>جمع برآوردی: <strong>{price(total)}</strong></p>}{unavailable&&!pending&&<ErrorBanner message="محصول ناموجود را از سبد حذف کنید."/>}<button className={buttonClass} disabled={busy||session!=='valid'||!!menu.error||(!pending&&unavailable)} onClick={()=>void submit()}>{busy?'در حال ارسال…':pending?'پیگیری / ارسال مجدد همان سفارش':'ثبت سفارش'}</button></section>}
 <ErrorBanner message={error}/>{notice&&<Notice>{notice}</Notice>}
 {session==='valid'&&orders.length>0&&<section className="rounded-2xl bg-white p-4"><h2 className="font-bold mb-3">سفارش‌های این نشست</h2>{orders.map(o=><div key={o._id} className="border-t py-2 text-sm space-y-1"><p>{o._id.slice(-6)} · {orderLabels[o.status]} · {price(o.totalAmount)}</p>{o.items.map((i,n)=><p key={`${i.productId}-${n}`} className="break-words text-stone-600">{i.productName} × {i.quantity}</p>)}</div>)}</section>}
 </>}</div></main>;
}
