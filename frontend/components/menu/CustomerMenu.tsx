'use client';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight, ChevronLeft, CircleHelp, RefreshCw, Search, ShoppingBag, Sparkles, Utensils } from 'lucide-react';
import { menuIcons } from './menuIcons';
import { useSelectedLayoutSegment } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Order, Product, Restaurant } from '@/types';
import { publicAPI } from '@/lib/api/publicAPI';
import { messageOf, statusOf } from '@/lib/api';
import { useResource } from '@/hooks/useResource';
import { categories, changeCart, isMenuCategory, menuCategoryOrder, MAX_LINES, newRequestKey, orderLabels, parsePending, safeBrandColor, storage, type PendingOrder } from '@/lib/menuRules';
import { ErrorBanner, Notice, price, secondaryClass, inputClass } from '@/components/phase1/ui';
import ProductTile from './ProductTile';
import MenuCart from './MenuCart';
import MenuChat from './MenuChat';

const sessionMessages = {
  none: 'برای ثبت سفارش، لینک یا QR نشست میز را از گارسون دریافت کنید.',
  checking: 'در حال بررسی نشست میز…',
  invalid: 'نشست میز معتبر نیست. برای سفارش از گارسون لینک جدید بگیرید.',
  network: 'ارتباط با نشست میز برقرار نشد. دوباره بررسی کنید.',
  valid: '',
};
export default function CustomerMenu({slug,code,token}:{slug:string;code:string;token:string}){
 const segment = useSelectedLayoutSegment();
 const selectedCategory = segment && isMenuCategory(segment) ? segment : null;
 const fetchMenu=useCallback(()=>publicAPI.menu(slug),[slug]);
 const menu=useResource<{restaurant:Restaurant;products:Product[]}|null>(fetchMenu,null,0,false);
 const [cart,setCart]=useState<Record<string,number>>({});
 const [searches, setSearches] = useState<Record<string, string>>({});
 const searchScope = selectedCategory ?? 'all';
 const search = searches[searchScope] ?? '';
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
 const previousSegment = useRef(segment);
 useEffect(() => {
  if (previousSegment.current !== segment) {
   previousSegment.current = segment;
   window.scrollTo({ top: 0, behavior: 'instant' });
  }
 }, [segment]);

 if (segment && !selectedCategory) return null;
 const menuPath = `/menu/${encodeURIComponent(slug)}`;
 const tableQuery = code ? `?table=${encodeURIComponent(code)}` : '';
 const query = search.trim().toLowerCase();
 const activeCategories = selectedCategory ? [selectedCategory] : menuCategoryOrder;
 const sections = activeCategories.map(category => ({
  category,
  products: products.filter(product => product.category === category &&
    `${product.name} ${product.description}`.toLowerCase().includes(query)),
 })).filter(section => section.products.length > 0);
 const background = safeBrandColor(restaurant?.theme.backgroundColor ?? '#f6f3eb');
 const accent = safeBrandColor(restaurant?.theme.accentColor ?? '#24483a');
 const classic = restaurant?.theme?.template === 'restaurant-classic';
 const title = selectedCategory ? categories[selectedCategory] : 'همهٔ منو';
 const visibleCount = sections.reduce((sum, section) => sum + section.products.length, 0);

 return (
  <main dir="rtl" className="min-h-screen" style={background}>
   <header className="bg-[#fffdf8] text-[#271f19]">
    <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-3 sm:px-8">
     <Link href={`${menuPath}${tableQuery}`} scroll={false} className="flex min-w-0 items-center gap-2 rounded-lg focus-visible:outline focus-visible:outline-2">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl sm:size-10" style={accent}><Utensils className="size-[18px]" aria-hidden="true" /></span>
      <span className="truncate text-sm font-extrabold sm:text-base">{restaurant?.name ?? 'منوی دیجیتال'}</span>
     </Link>
     {restaurant && (
      <button type="button" aria-label="سفارش‌های شما" onClick={() => setPanel('cart')} className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-[#eaded0] px-2.5 text-xs font-extrabold hover:bg-[#f6efe4] focus-visible:outline focus-visible:outline-2 sm:gap-2 sm:px-4 sm:text-sm">
       <ShoppingBag className="size-4 shrink-0" aria-hidden="true" />
       سفارش‌های شما <span aria-live="polite" className="grid min-w-6 place-items-center rounded-full px-1.5 py-0.5 text-xs" style={accent}>{count.toLocaleString('fa-IR')}</span>
      </button>
     )}
    </div>
   </header>

   {restaurant && !selectedCategory && (
    <div className="mx-auto max-w-7xl p-3 sm:px-8 sm:pb-5 sm:pt-4">
     <div className="relative isolate grid min-h-52 overflow-hidden rounded-[1.6rem] sm:min-h-[19rem] sm:grid-cols-[1.05fr_1fr] sm:rounded-[2rem]" style={safeBrandColor(restaurant.theme.primaryColor)}>
      <div className="relative z-[1] flex flex-col justify-center p-5 sm:p-10 lg:p-14">
       <p className="mb-2 text-sm font-medium opacity-90">منوی دیجیتال</p>
       <p className="max-w-xl break-words text-3xl font-black leading-tight sm:text-5xl lg:text-6xl">{restaurant.theme.title || restaurant.name}</p>
       {restaurant.theme.subtitle && <p className="mt-3 max-w-lg break-words text-sm leading-7 sm:text-base">{restaurant.theme.subtitle}</p>}
      </div>
      <div className="relative min-h-28 overflow-hidden sm:min-h-0">
       <Image src="/images/menu-cover.webp" alt="" fill priority sizes="(max-width:640px) 95vw, 48vw" className="object-cover object-[center_52%]" />
      </div>
     </div>
    </div>
   )}

   {restaurant && (
    <nav aria-label="دسته‌بندی منو" className="sticky top-0 z-10 border-y border-[#ebe2d7] bg-[#fffdf8]/95 backdrop-blur-md">
     <div className="mx-auto grid max-w-7xl grid-cols-3 gap-1.5 px-3 py-2 sm:flex sm:flex-wrap sm:gap-2 sm:px-8 sm:py-3">
      {[null, ...menuCategoryOrder].map(category => {
       const active = selectedCategory === category;
       const href = `${menuPath}${category ? `/${category}` : ''}${tableQuery}`;
       const Icon = menuIcons[category ?? 'all'];
       return (
        <Link key={category ?? 'all'} href={href} scroll={false} style={active ? accent : undefined} aria-current={active ? 'page' : undefined}
         className={`flex min-h-11 min-w-0 items-center justify-center gap-1 rounded-2xl px-1.5 py-2 text-center text-xs font-extrabold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 sm:gap-2 sm:px-5 sm:text-sm ${active ? '' : 'bg-[#f5eee3] text-[#413427] hover:bg-[#eee1d0]'}`}>
         <Icon aria-hidden="true" className="size-3.5 shrink-0 sm:size-4" />
         {category ? categories[category] : 'همهٔ منو'}
        </Link>
       );
      })}
     </div>
    </nav>
   )}

   <div className="mx-auto max-w-7xl space-y-5 px-3 pb-28 pt-5 sm:space-y-8 sm:px-8 sm:pt-8">
    <ErrorBanner message={menu.error} />
    {menu.loading ? <Notice>در حال دریافت منو…</Notice> : !restaurant ? (
     <button className={`${secondaryClass} bg-white text-stone-900`} onClick={() => void menu.reload()}>تلاش مجدد</button>
    ) : <>
     {sessionMessages[session] && (
      <div role="status" className="flex items-start gap-2 rounded-2xl border border-[#eaded0] bg-[#fffaf0] px-3 py-2.5 text-xs leading-6 text-[#624a2d] sm:w-fit sm:px-4 sm:text-sm">
       <CircleHelp aria-hidden="true" className="mt-1 size-4 shrink-0" />{sessionMessages[session]}
      </div>
     )}
     <ErrorBanner message={sessionError} />
     {token && session !== 'valid' && <button className={`${secondaryClass} bg-white text-stone-900`} onClick={() => void refreshOrders()}>بررسی مجدد نشست</button>}

     <div className="grid gap-3 border-b border-current/15 pb-4 sm:grid-cols-[1fr_minmax(18rem,25rem)] sm:items-end">
      <div>
       <h1 className="text-3xl font-black leading-tight sm:text-5xl">{title}</h1>
       <p className="mt-1 text-sm opacity-80">{visibleCount.toLocaleString('fa-IR')} محصول</p>
      </div>
      <div className="flex min-w-0 items-center gap-2">
       <div className="relative min-w-0 flex-1 text-stone-900">
        <Search aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-stone-600" />
        <input type="search" aria-label="جست‌وجوی منو" placeholder={selectedCategory ? `جست‌وجو در ${title}…` : 'جست‌وجوی محصولات…'}
         className={`${inputClass} min-h-12 rounded-2xl border-[#ded1c1] bg-[#fffdf8] pr-9 text-base`} value={search}
         onChange={event => setSearches(previous => ({ ...previous, [searchScope]: event.target.value }))} />
       </div>
       <button aria-label="به‌روزرسانی منو" className={`${secondaryClass} grid size-12 shrink-0 place-items-center rounded-2xl border-[#ded1c1] bg-[#fffdf8] p-0 text-stone-900`} onClick={() => void menu.reload()}>
        <RefreshCw aria-hidden="true" className="size-4" />
       </button>
      </div>
     </div>

     {!sections.length && <Notice>{query ? 'محصولی مطابق جست‌وجو یافت نشد.' : 'در حال حاضر محصولی در این صفحه موجود نیست.'}</Notice>}
     <div className={selectedCategory ? undefined : 'grid grid-cols-1 gap-5 sm:gap-8 lg:grid-cols-2'}>
      {sections.map(({ category, products: items }) => (
       <section key={category} id={`menu-${category}`} className={!selectedCategory && items.length > 1 ? "lg:col-span-2" : undefined}>
        {!selectedCategory && (
         <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-xl font-extrabold sm:text-2xl">{categories[category]}</h2>
          <Link href={`${menuPath}/${category}${tableQuery}`} scroll={false}
           className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm font-bold underline-offset-4 hover:underline">
           صفحهٔ {categories[category]} <ChevronLeft aria-hidden="true" className="size-4" />
          </Link>
         </div>
        )}
        <div className={`grid grid-cols-1 gap-3 sm:gap-4 ${classic ? 'lg:grid-cols-2' : 'sm:grid-cols-2 xl:grid-cols-3'} ${!selectedCategory && items.length === 1 ? '!grid-cols-1' : ''}`}>
         {items.map(product => (
          <ProductTile key={product._id} product={product} count={cart[product._id] ?? 0}
           canAdd={canEdit && !menu.error && (!!cart[product._id] || cartItems.length < MAX_LINES)}
           onAdd={() => addProduct(product._id)} classic={classic} standalone={!!selectedCategory} showImage={restaurant.theme.showImages !== false} accent={accent} />
         ))}
        </div>
       </section>
      ))}
     </div>

     {!panel && <ErrorBanner message={error} />}
     {notice && <Notice>{notice}</Notice>}
     {session === 'valid' && orders.length > 0 && (
      <section className="rounded-3xl border border-[#e4ddd0] bg-white p-5 text-stone-900">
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
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between gap-2 px-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
     {count > 0 ? (
      <button type="button" onClick={() => setPanel('cart')} className="pointer-events-auto flex min-h-14 min-w-0 items-center gap-2 rounded-2xl bg-[#261d16] px-3 py-2.5 text-right text-xs font-bold text-white shadow-lg hover:bg-[#3b2c21] sm:gap-3 sm:px-5 sm:text-sm">
       <ShoppingBag aria-hidden="true" className="size-4 shrink-0" />
       <span>مشاهده سفارش‌های شما <span className="block text-xs text-[#f5d9ba] sm:inline">· {price(total)}</span></span>
       <ArrowUpRight aria-hidden="true" className="hidden size-4 sm:block" />
      </button>
     ) : <span />}
     <button type="button" aria-label="باز کردن دستیار منو" aria-haspopup="dialog" style={accent} onClick={() => setPanel('chat')} className="pointer-events-auto grid size-14 shrink-0 place-items-center rounded-full shadow-lg ring-4 ring-white transition-transform hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 sm:size-16">
      <span aria-hidden="true" dir="ltr" className="flex items-center gap-0.5 text-xs font-black"><Sparkles className="size-4" /> AI</span>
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
