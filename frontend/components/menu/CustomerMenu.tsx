'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Order, Product, Restaurant } from '@/types';
import { publicAPI } from '@/lib/api/publicAPI';
import { messageOf, statusOf } from '@/lib/api';
import { useResource } from '@/hooks/useResource';
import { categories, changeCart, MAX_LINES, newRequestKey, orderLabels, parsePending, safeBrandColor, storage, type PendingOrder } from '@/lib/menuRules';
import { ErrorBanner, Notice, price, secondaryClass, inputClass } from '@/components/phase1/ui';
import ProductTile from './ProductTile';
import MenuCart from './MenuCart';
import MenuChat from './MenuChat';

const categoryOrder = ['food', 'drinks', 'tea', 'cakes', 'desserts'] as const;
const sessionMessages = {
  none: 'برای ثبت سفارش، لینک یا QR نشست میز را از گارسون دریافت کنید.',
  checking: 'در حال بررسی نشست میز…',
  invalid: 'نشست میز معتبر نیست. برای سفارش از گارسون لینک جدید بگیرید.',
  network: 'ارتباط با نشست میز برقرار نشد. دوباره بررسی کنید.',
  valid: '',
};
export default function CustomerMenu({slug,code,token}:{slug:string;code:string;token:string}){
 const fetchMenu=useCallback(()=>publicAPI.menu(slug),[slug]);
 const menu=useResource<{restaurant:Restaurant;products:Product[]}|null>(fetchMenu,null,0,false);
 const [cart,setCart]=useState<Record<string,number>>({});const [search,setSearch]=useState('');
 const [panel,setPanel]=useState<'cart'|'chat'|null>(null);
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
 useEffect(()=>{mounted.current=true;const recovered=token?parsePending(storage.get(pendingKey)):null;setPending(recovered);if(recovered){setCart(Object.fromEntries(recovered.items.map(i=>[i.productId,i.quantity])));setPanel('cart');}setReady(true);void refreshOrders();const timer=window.setInterval(()=>{if(!document.hidden)void refreshOrders();},10000);return()=>{mounted.current=false;revision.current++;polling.current=null;clearInterval(timer);};},[pendingKey,token,refreshOrders]);
 const products=menu.data?.products??[];
 const restaurant=menu.data?.restaurant;
 const cartItems=Object.entries(cart).map(([productId,quantity])=>({productId,quantity}));
 const unavailable=cartItems.some(i=>!products.some(p=>p._id===i.productId&&p.isAvailable));
 const total=cartItems.reduce((sum,i)=>sum+(products.find(p=>p._id===i.productId)?.price??0)*i.quantity,0);
 const canEdit = ready && !pending && !busy;
 const canSubmit = ready && !busy && session === 'valid' && !menu.error &&
   (!!pending || (cartItems.length > 0 && !unavailable));
 const count = cartItems.reduce((sum, item) => sum + item.quantity, 0);

 function change(id: string, delta: number) {
  if (inFlight.current || !canEdit) return;
  setCart(old => changeCart(old, id, delta));
  setNotice('');
 }

 function addProduct(id: string) {
  change(id, 1);
  setPanel('cart');
 }
 async function submit(){
  if(inFlight.current||session!=='valid'||!ready||!!menu.error||(!pending&&(!cartItems.length||unavailable)))return;
  inFlight.current=true;revision.current++;polling.current=null;setBusy(true);setError('');setNotice('');let draft=pending;
  try{
   if(!draft){draft={key:newRequestKey(),items:cartItems};if(!storage.set(pendingKey,JSON.stringify(draft)))throw new Error('ذخیره امن وضعیت سفارش در مرورگر ممکن نیست. لطفاً از گارسون کمک بگیرید.');setPending(draft);}
   const order=await publicAPI.create(slug,code,token,draft.key,draft.items);
   storage.remove(pendingKey);
   if(mounted.current){setPending(null);setCart({});setPanel(null);setOrders(old=>[order,...old.filter(o=>o._id!==order._id)]);setNotice('سفارش ثبت شد.');}
  }catch(e){if(mounted.current){const status=statusOf(e);setError(messageOf(e));if(status===401||status===403||status===404){setSession('invalid');setOrders([]);}if(status===400){storage.remove(pendingKey);setPending(null);void menu.reload();}}}
  finally{inFlight.current=false;if(mounted.current){setBusy(false);void refreshOrders();}}
 }
 const query = search.trim().toLowerCase();
 const sections = categoryOrder.map(category => ({
  category,
  products: products.filter(product => product.category === category &&
    `${product.name} ${product.description}`.toLowerCase().includes(query)),
 })).filter(section => section.products.length > 0);
 const classic = restaurant?.theme?.template === 'restaurant-classic';

 return (
  <main dir="rtl" className="min-h-screen bg-[#f7f4ed] text-[#29251f]">
   <header
    style={safeBrandColor(restaurant?.theme?.primaryColor)}
    className="relative overflow-hidden bg-[radial-gradient(ellipse_at_bottom_left,_#0003,_transparent_65%)]"
   >
    <div aria-hidden="true" className="pointer-events-none absolute -left-20 -top-32 size-80 rounded-full border border-current opacity-10 sm:size-[30rem]" />
    <div aria-hidden="true" className="pointer-events-none absolute -left-12 -top-24 size-64 rounded-full border border-current opacity-10 sm:size-[26rem]" />
    <div className="relative mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-5 px-5 pb-10 pt-12 sm:px-8 sm:pb-16 sm:pt-20">
     <div className="min-w-0">
      <p className="mb-3 text-sm font-medium">منوی دیجیتال</p>
      <h1 className="break-words text-4xl font-black leading-tight sm:text-6xl">{restaurant?.name ?? 'منو'}</h1>
     </div>
     {restaurant && (
      <button type="button" onClick={() => setPanel('cart')} className="inline-flex items-center gap-3 rounded-full bg-[#fffdf8] px-4 py-2.5 text-sm font-bold text-stone-900 shadow-sm hover:bg-stone-100">
       سبد خرید <span aria-live="polite" className="grid min-w-7 place-items-center rounded-full bg-stone-900 px-2 py-1 text-xs text-white">{count.toLocaleString('fa-IR')}</span>
      </button>
     )}
    </div>
   </header>

   {sections.length > 0 && (
    <nav aria-label="دسته‌بندی منو" className="sticky top-0 z-10 border-b border-[#e4ddd0] bg-[#f7f4ed]/95 backdrop-blur">
     <div className="mx-auto flex max-w-6xl gap-2 overflow-x-auto px-5 py-3 sm:px-8">
      {sections.map(({ category }) => (
       <a key={category} href={`#menu-${category}`} className="shrink-0 rounded-full border border-[#ded5c6] bg-white px-4 py-2 text-sm font-bold hover:border-stone-800 hover:bg-stone-900 hover:text-white">
        {categories[category]}
       </a>
      ))}
     </div>
    </nav>
   )}

   <div className="mx-auto max-w-6xl space-y-6 px-5 pb-28 pt-6 sm:px-8">
    <ErrorBanner message={menu.error} />
    {menu.loading ? <Notice>در حال دریافت منو…</Notice> : !restaurant ? (
     <button className={secondaryClass} onClick={() => void menu.reload()}>تلاش مجدد</button>
    ) : <>
     {sessionMessages[session] && <Notice>{sessionMessages[session]}</Notice>}
     <ErrorBanner message={sessionError} />
     {token && session !== 'valid' && <button className={secondaryClass} onClick={() => void refreshOrders()}>بررسی مجدد نشست</button>}

     <div className="flex items-center gap-2">
      <input type="search" aria-label="جست‌وجوی منو" placeholder="جست‌وجوی غذا یا نوشیدنی…" className={`${inputClass} min-w-0 rounded-full py-3`} value={search} onChange={event => setSearch(event.target.value)} />
      <button className={`${secondaryClass} shrink-0 rounded-full`} onClick={() => void menu.reload()}>بروزرسانی</button>
     </div>

     {!sections.length && <Notice>{products.length ? 'محصولی مطابق جست‌وجو یافت نشد.' : 'در حال حاضر محصولی موجود نیست.'}</Notice>}
     {sections.map(({ category, products: items }) => (
      <section key={category} id={`menu-${category}`} className="scroll-mt-24">
       <div className="mb-4 flex items-center gap-4">
        <h2 className="text-2xl font-black">{categories[category]}</h2>
        <span aria-hidden="true" className="h-px flex-1 bg-[#ded5c6]" />
       </div>
       <div className={`grid grid-cols-1 gap-4 ${classic ? 'lg:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-3'}`}>
        {items.map(product => (
         <ProductTile key={product._id} product={product} count={cart[product._id] ?? 0}
          canAdd={canEdit && !menu.error && (!!cart[product._id] || cartItems.length < MAX_LINES)}
          onAdd={() => addProduct(product._id)} classic={classic} />
        ))}
       </div>
      </section>
     ))}

     {!panel && <ErrorBanner message={error} />}
     {notice && <Notice>{notice}</Notice>}
     {session === 'valid' && orders.length > 0 && (
      <section className="rounded-3xl border border-[#e4ddd0] bg-white p-5">
       <h2 className="mb-3 text-lg font-bold">سفارش‌های این نشست</h2>
       {orders.map(order => (
        <div key={order._id} className="space-y-1 border-t py-2 text-sm">
         <p>{order._id.slice(-6)} · {orderLabels[order.status]} · {price(order.totalAmount)}</p>
         {order.items.map((item, index) => <p key={`${item.productId}-${index}`} className="break-words text-stone-600">{item.productName} × {item.quantity}</p>)}
        </div>
       ))}
      </section>
     )}
    </>}
   </div>

   {restaurant && (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between gap-2 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
     {count > 0 ? (
      <button type="button" onClick={() => setPanel('cart')} className="pointer-events-auto rounded-full bg-stone-900 px-4 py-3 text-sm font-bold text-white shadow-lg hover:bg-stone-700">
       مشاهده سبد · {count.toLocaleString('fa-IR')}
      </button>
     ) : <span />}
     <button type="button" aria-label="باز کردن دستیار منو" aria-haspopup="dialog" onClick={() => setPanel('chat')} className="pointer-events-auto grid size-14 shrink-0 place-items-center rounded-full bg-[#24483a] text-sm font-black tracking-wide text-white shadow-lg ring-4 ring-white hover:bg-[#32614f] sm:size-16">
      <span aria-hidden="true" dir="ltr">✦ AI</span>
     </button>
    </div>
   )}
   {panel === 'cart' && <MenuCart items={cartItems} products={products} total={total} busy={busy} pending={!!pending}
    canEdit={canEdit} canSubmit={canSubmit} unavailable={unavailable} error={error}
    sessionMessage={sessionMessages[session]} onChange={change} onClose={() => setPanel(null)} onSubmit={() => void submit()} />}
   <MenuChat open={panel === 'chat'} onClose={() => setPanel(null)} products={products} />
  </main>
 );
}
