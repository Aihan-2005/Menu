'use client';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowDown, ChevronLeft, CircleHelp, ClipboardList, RefreshCw, Search, ShoppingBag, Sparkles, Utensils, X } from 'lucide-react';
import { menuIcons } from './menuIcons';
import { useSelectedLayoutSegment } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Order, Product, Restaurant } from '@/types';
import { publicAPI } from '@/lib/api/publicAPI';
import { messageOf, statusOf } from '@/lib/api';
import { useResource } from '@/hooks/useResource';
import { categories, changeCart, isMenuCategory, menuCategoryOrder, MAX_LINES, newRequestKey, parsePending, safeBrandColor, storage, type PendingOrder } from '@/lib/menuRules';
import { ErrorBanner, Notice, price, secondaryClass, inputClass } from '@/components/phase1/ui';
import ProductTile from './ProductTile';
import MenuCart from './MenuCart';
import MenuChat from './MenuChat';
import MenuHighlights from './MenuHighlights';
import MenuProductDetails from './MenuProductDetails';
import OrderTracking from './OrderTracking';

const sessionMessages = {
  none: 'برای ثبت سفارش، لینک یا QR نشست میز را از گارسون دریافت کنید.',
  checking: 'در حال بررسی نشست میز…',
  invalid: 'نشست میز معتبر نیست. برای سفارش از گارسون لینک جدید بگیرید.',
  network: 'ارتباط با نشست میز برقرار نشد. دوباره بررسی کنید.',
  valid: '',
};
const normalizeSearch = (value: string) => value.toLowerCase().replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[‌\s]+/g, ' ').trim();

export default function CustomerMenu({ slug, code, token, orderCode }: { slug: string; code: string; token: string; orderCode: string }){
 const segment = useSelectedLayoutSegment();
 const selectedCategory = segment && isMenuCategory(segment) ? segment : null;
 const fetchMenu=useCallback(()=>publicAPI.menu(slug),[slug]);
 const menu=useResource<{restaurant:Restaurant;products:Product[]}|null>(fetchMenu,null,0,false);
 const [cart,setCart]=useState<Record<string,number>>({});
 const [searches, setSearches] = useState<Record<string, string>>({});
 const searchScope = selectedCategory ?? 'all';
 const search = searches[searchScope] ?? '';
 const [panel,setPanel]=useState<'cart'|'chat'|'orders'|'product'|null>(null);
 const [productId, setProductId] = useState<string | null>(null);
 const [tableNumber, setTableNumber] = useState<number | null>(null);
 const [orders,setOrders]=useState<Order[]>([]);const [session,setSession]=useState<'none'|'checking'|'valid'|'invalid'|'network'>(orderCode ? 'checking' : 'valid');
 const [sessionError,setSessionError]=useState(''),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const [busy,setBusy]=useState(false),[pending,setPending]=useState<PendingOrder|null>(null),[ready,setReady]=useState(false);
 const inFlight=useRef(false),mounted=useRef(false),polling=useRef<number|null>(null),revision=useRef(0);
 const pendingKey=`smartmenu-pending:${slug}:${orderCode}:${token}`;
 const refreshOrders=useCallback(async()=>{
  if(!token||polling.current!==null||inFlight.current)return;
  const current=++revision.current;polling.current=current;
  try{const data=await publicAPI.orders(slug,orderCode,token);if(mounted.current&&current===revision.current){setOrders(data.orders);setTableNumber(data.tableNumber);setSession('valid');setSessionError('');}}
  catch(e){if(mounted.current&&current===revision.current){const status=statusOf(e);setSession(status===401||status===403||status===404?'invalid':'network');setSessionError(messageOf(e));if(status===401||status===403||status===404){setOrders([]);setTableNumber(null);}}}
  finally{if(polling.current===current)polling.current=null;}
 },[slug,orderCode,token]);
 useEffect(() => {
  mounted.current = true;
  const recovered = token ? parsePending(storage.get(pendingKey)) : null;
  setPending(recovered);
  if (recovered) {
   setCart(Object.fromEntries(recovered.items.map(item => [item.productId, item.quantity])));
   setPanel('cart');
  }
  setReady(true);
  void refreshOrders();
  const refreshVisible = () => { if (!document.hidden) void refreshOrders(); };
  const timer = window.setInterval(refreshVisible, orderCode ? 5000 : 10000);
  document.addEventListener('visibilitychange', refreshVisible);
  return () => {
   mounted.current = false;
   revision.current++;
   polling.current = null;
   clearInterval(timer);
   document.removeEventListener('visibilitychange', refreshVisible);
  };
 }, [pendingKey, token, orderCode, refreshOrders]);
 const products=menu.data?.products??[];
 const restaurant=menu.data?.restaurant;
 const selectedProduct = panel === 'product' ? products.find(product => product._id === productId) : undefined;
 const cartItems=Object.entries(cart).map(([productId,quantity])=>({productId,quantity}));
 const unavailable=cartItems.some(i=>!products.some(p=>p._id===i.productId&&p.isAvailable));
 const total=cartItems.reduce((sum,i)=>sum+(products.find(p=>p._id===i.productId)?.price??0)*i.quantity,0);
 const canEdit = ready && !pending && !busy;
 const canAddProduct = (product: Product) => canEdit && !menu.error && product.isAvailable &&
   (!!cart[product._id] || cartItems.length < MAX_LINES);
 function showProduct(id: string) {
  setProductId(id);
  setPanel('product');
 }
 const canSubmit = ready && !busy && session === 'valid' && !menu.error &&
   (!!pending || (cartItems.length > 0 && !unavailable));
 const count = cartItems.reduce((sum, item) => sum + item.quantity, 0);

 function change(id: string, delta: number) {
  if (inFlight.current || !canEdit) return;
  setCart(old => changeCart(old, id, delta));
  setNotice('');
 }

 async function submit(){
  if(inFlight.current||session!=='valid'||!ready||!!menu.error||(!pending&&(!cartItems.length||unavailable)))return;
  inFlight.current=true;revision.current++;polling.current=null;setBusy(true);setError('');setNotice('');let draft=pending;
  try{
   if(!draft){draft={key:newRequestKey(),items:cartItems};if(!storage.set(pendingKey,JSON.stringify(draft)))throw new Error('ذخیره امن وضعیت سفارش در مرورگر ممکن نیست. لطفاً از گارسون کمک بگیرید.');setPending(draft);}
   const order=await publicAPI.create(slug,orderCode,token,draft.key,draft.items);
   storage.remove(pendingKey);
   if(mounted.current){setPending(null);setCart({});setPanel('orders');setOrders(old=>[order,...old.filter(o=>o._id!==order._id)]);setNotice('سفارش ثبت شد.');}
  }catch(e){if(mounted.current){const status=statusOf(e);setError(messageOf(e));if(status===401||status===403||status===404){setSession('invalid');setOrders([]);setTableNumber(null);}if(status===400){storage.remove(pendingKey);setPending(null);void menu.reload();}}}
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
 const query = normalizeSearch(search);
 const categoryCounts = products.reduce<Partial<Record<Product['category'], number>>>((counts, product) => {
  counts[product.category] = (counts[product.category] ?? 0) + 1;
  return counts;
 }, {});
 const tableLabel = !orderCode ? 'تحویل از پیشخوان' : tableNumber === null ? 'نشست معتبر' : `میز ${tableNumber.toLocaleString('fa-IR')}`;
 const hasOrders = orders.length > 0;
 const activeCategories = selectedCategory ? [selectedCategory] : menuCategoryOrder;
 const sections = activeCategories.map(category => ({
  category,
  products: products.filter(product => product.category === category &&
    normalizeSearch(`${product.name} ${product.description}`).includes(query)),
 })).filter(section => section.products.length > 0);
 const background = safeBrandColor(restaurant?.theme.backgroundColor ?? '#f6f3eb');
 const accent = safeBrandColor(restaurant?.theme.accentColor ?? '#24483a');
 const classic = restaurant?.theme?.template === 'restaurant-classic';
 const title = selectedCategory ? categories[selectedCategory] : 'همهٔ منو';
 const visibleCount = sections.reduce((sum, section) => sum + section.products.length, 0);
 const compactOverview = !selectedCategory && sections.length > 1 && sections.every(section => section.products.length === 1);

 return (
  <main dir="rtl" className="min-h-screen" style={background}>
   <header className="border-b border-[#eee4d7] bg-[#fffdf8] text-[#271f19]">
    <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:px-8">
     <Link href={`${menuPath}${tableQuery}`} scroll={false} className="flex min-w-0 items-center gap-2 rounded-lg focus-visible:outline focus-visible:outline-2">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl sm:size-10" style={accent}><Utensils className="size-[18px]" aria-hidden="true" /></span>
      <span className="truncate text-sm font-extrabold sm:text-base">{restaurant?.name ?? 'منوی دیجیتال'}</span>
     </Link>
     {restaurant && (
      <button type="button" aria-label="سفارش‌های شما" aria-haspopup="dialog" onClick={() => setPanel('cart')}
       className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-[#eaded0] px-2.5 text-xs font-extrabold hover:bg-[#f6efe4] focus-visible:outline focus-visible:outline-2 sm:gap-2 sm:px-4 sm:text-sm">
       <ShoppingBag className="size-4 shrink-0" aria-hidden="true" />
       سفارش‌های شما <span aria-live="polite" className="grid min-w-6 place-items-center rounded-full px-1.5 py-0.5 text-xs" style={accent}>{count.toLocaleString('fa-IR')}</span>
      </button>
     )}
    </div>
   </header>

   {restaurant && !selectedCategory && (
    <section aria-label={restaurant.theme.title || restaurant.name} className="mx-auto max-w-7xl px-3 pt-3 sm:px-8 sm:pt-5">
     <div className="relative isolate min-h-[13rem] overflow-hidden rounded-[1.75rem] sm:min-h-[18rem] sm:rounded-[2.25rem]" style={safeBrandColor(restaurant.theme.primaryColor)}>
      <div className="absolute inset-y-0 left-0 w-[49%] overflow-hidden sm:w-[52%]">
       <Image src="/images/menu-cover.webp" alt="" fill priority sizes="(max-width:640px) 49vw, 52vw" className="object-cover object-center" />
       <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-l from-black/20 to-transparent" />
      </div>
      <div className="relative z-[1] flex min-h-[13rem] w-[55%] flex-col items-start justify-center gap-2.5 py-5 pe-2 ps-4 sm:min-h-[18rem] sm:gap-3 sm:px-9 lg:px-12">
       <p className="max-w-full break-words text-2xl font-black leading-tight sm:text-5xl lg:text-6xl">{restaurant.theme.title || restaurant.name}</p>
       {restaurant.theme.subtitle && <p className="max-w-lg break-words text-xs leading-6 sm:text-base sm:leading-8">{restaurant.theme.subtitle}</p>}
       <a href="#menu-catalog" className="mt-1 inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[#fff8eb] px-3 text-xs font-extrabold text-[#36271d] shadow-sm hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 sm:px-5 sm:text-sm">
        انتخاب از منو <ArrowDown aria-hidden="true" className="size-4 shrink-0" />
       </a>
      </div>
     </div>
    </section>
   )}

   <div className="mx-auto max-w-7xl pb-28 lg:grid lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-6 lg:px-8 lg:pt-5">
    {restaurant && (
     <nav aria-label="دسته‌بندی منو" className="sticky top-0 z-10 mt-3 self-start border-y border-[#ebe2d7] bg-[#fffdf8]/95 text-[#413427] backdrop-blur-md lg:top-4 lg:mt-0 lg:rounded-2xl lg:border lg:bg-[#fffdf8] lg:p-2.5 lg:shadow-sm">
      <p className="hidden px-3 pb-2 pt-2 text-xs font-extrabold text-[#625244] lg:block">دسته‌بندی‌ها</p>
      <div className="grid grid-cols-3 gap-1 px-3 py-1.5 sm:flex sm:flex-wrap sm:gap-2 sm:px-8 sm:py-2 lg:grid lg:grid-cols-1 lg:gap-1 lg:p-0">
       {[null, ...menuCategoryOrder].map(category => {
        const active = selectedCategory === category;
        const href = `${menuPath}${category ? `/${category}` : ''}${tableQuery}`;
        const Icon = menuIcons[category ?? 'all'];
        const itemCount = category ? categoryCounts[category] ?? 0 : products.length;
        return (
         <Link key={category ?? 'all'} href={href} scroll={false} style={active ? accent : undefined} aria-current={active ? 'page' : undefined}
          className={`flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-xl px-1.5 py-2 text-center text-xs font-extrabold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 sm:px-5 sm:text-sm lg:justify-start lg:px-3 ${active ? '' : 'bg-[#f5eee3] hover:bg-[#eee1d0] lg:bg-transparent'}`}>
          <Icon aria-hidden="true" className="size-4 shrink-0" />
          {category ? categories[category] : 'همهٔ منو'}
          <span aria-hidden="true" className="ms-auto hidden text-xs opacity-75 lg:inline">{itemCount.toLocaleString('fa-IR')}</span>
         </Link>
        );
       })}
      </div>
     </nav>
    )}

    <div id="menu-catalog" className="min-w-0 scroll-mt-28 space-y-4 px-3 pt-3 sm:space-y-6 sm:px-8 lg:px-0 lg:pt-0">
     <ErrorBanner message={menu.error} />
     {menu.loading ? <Notice>در حال دریافت منو…</Notice> : !restaurant ? (
      <button className={`${secondaryClass} bg-white text-stone-900`} onClick={() => void menu.reload()}>تلاش مجدد</button>
     ) : <>
      <div className="grid gap-2.5 sm:grid-cols-[minmax(0,1fr)_minmax(16rem,24rem)] sm:items-end">
       <div>
        <h1 className="text-2xl font-black leading-tight sm:text-4xl">{title}</h1>
        <p className="mt-1 text-xs opacity-90 sm:text-sm">{visibleCount.toLocaleString('fa-IR')} محصول</p>
       </div>
       <div className="flex min-w-0 items-center gap-2">
        <div className="relative min-w-0 flex-1 text-stone-900">
         <Search aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-stone-600" />
         <input type="search" aria-label="جست‌وجوی منو" placeholder={selectedCategory ? `جست‌وجو در ${title}…` : 'جست‌وجوی غذا، نوشیدنی و دسر…'}
          className={`${inputClass} min-h-11 rounded-xl border-[#ded1c1] bg-[#fffdf8] pl-10 pr-9 text-base [&::-webkit-search-cancel-button]:hidden`} value={search}
          onChange={event => setSearches(previous => ({ ...previous, [searchScope]: event.target.value }))} />
         {search && <button type="button" aria-label="پاک کردن جست‌وجو"
          className="absolute inset-y-0 left-0 grid w-10 place-items-center rounded-xl hover:bg-stone-100"
          onClick={() => setSearches(previous => ({ ...previous, [searchScope]: '' }))}><X aria-hidden="true" className="size-4" /></button>}
        </div>
        <button aria-label="به‌روزرسانی منو" className={`${secondaryClass} grid size-11 shrink-0 place-items-center rounded-xl border-[#ded1c1] bg-[#fffdf8] p-0 text-stone-900`} onClick={() => void menu.reload()}>
         <RefreshCw aria-hidden="true" className="size-4" />
        </button>
       </div>
      </div>

      {session === 'valid' ? (
       <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#c8dbca] bg-[#ebf4eb] px-3 py-2 text-xs font-bold text-[#234836] sm:text-sm">
        <span className="flex items-center gap-1.5"><span aria-hidden="true" className="size-2 rounded-full bg-[#438362]" />{tableLabel} · آمادهٔ سفارش</span>
        {hasOrders && count > 0 && <button type="button" onClick={() => setPanel('orders')} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-1.5 underline underline-offset-4 hover:bg-white/70"><ClipboardList aria-hidden="true" className="size-4" /> پیگیری سفارش</button>}
       </div>
      ) : (
       <div role="status" className="flex flex-wrap items-center gap-2 rounded-xl border border-[#eaded0] bg-[#fffaf0] px-3 py-2 text-xs leading-5 text-[#624a2d] sm:text-sm">
        <CircleHelp aria-hidden="true" className="size-4 shrink-0" /><span className="min-w-0 flex-1">{sessionMessages[session]}</span>
        {session === 'invalid' && orderCode && !pending && <Link href={menuPath} className="min-h-9 font-bold underline">منوی سفارش پیشخوان</Link>}
        {token && session !== 'checking' && <button type="button" className="min-h-9 font-bold underline" onClick={() => void refreshOrders()}>بررسی مجدد نشست</button>}
       </div>
      )}
      <ErrorBanner message={sessionError} />

      {!selectedCategory && !query && restaurant.theme.showImages !== false && <MenuHighlights products={products} onSelect={showProduct} />}

      {!sections.length && (
       <div role="status" className="grid justify-items-center gap-3 rounded-2xl border border-dashed border-[#ded1c1] bg-[#fffdf8] p-6 text-center text-sm font-bold text-[#413427]">
        <Search aria-hidden="true" className="size-6" />
        {query ? 'محصولی مطابق جست‌وجو یافت نشد.' : 'در حال حاضر محصولی در این صفحه موجود نیست.'}
       </div>
      )}
      <div id="menu-items" className={`scroll-mt-28 lg:scroll-mt-5 ${compactOverview ? 'grid grid-cols-1 gap-5 sm:gap-6 xl:grid-cols-2' : 'space-y-5 sm:space-y-7'}`}>
       {sections.map(({ category, products: items }) => {
        const Icon = menuIcons[category];
        return (
         <section key={category} id={`menu-${category}`}>
          {!selectedCategory && (
           <div className="mb-2.5 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-lg font-extrabold sm:text-2xl"><Icon aria-hidden="true" className="size-4 sm:size-5" />{categories[category]}</h2>
            <Link href={`${menuPath}/${category}${tableQuery}`} scroll={false}
             className="inline-flex min-h-11 items-center gap-1 rounded-lg px-1.5 text-xs font-bold underline-offset-4 hover:underline sm:text-sm">
             صفحهٔ {categories[category]} <ChevronLeft aria-hidden="true" className="size-4" />
            </Link>
           </div>
          )}
          <div className={`grid grid-cols-1 gap-2.5 sm:gap-3 ${items.length > 1 ? classic ? 'xl:grid-cols-2' : 'sm:grid-cols-2 xl:grid-cols-3' : ''}`}>
           {items.map(product => (
            <ProductTile key={product._id} product={product} count={cart[product._id] ?? 0}
             canAdd={canAddProduct(product)} onDetails={() => showProduct(product._id)}
             canRemove={canEdit} onChange={delta => change(product._id, delta)} classic={classic || items.length === 1}
             standalone={!!selectedCategory} showImage={restaurant.theme.showImages !== false} accent={accent} />
           ))}
          </div>
         </section>
        );
       })}
      </div>
      {!panel && <ErrorBanner message={error} />}
      {!panel && notice && <Notice>{notice}</Notice>}
     </>}
    </div>
   </div>

   {restaurant && (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 mx-auto flex max-w-7xl items-end justify-between gap-2 px-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-8">
     {count > 0 || hasOrders ? (
      <button type="button" aria-haspopup="dialog" onClick={() => setPanel(count > 0 ? 'cart' : 'orders')} style={accent}
       className="pointer-events-auto flex min-h-14 min-w-0 items-center gap-2 rounded-2xl px-3 py-2.5 text-right text-xs font-bold shadow-lg ring-1 ring-white/90 hover:brightness-110 sm:gap-3 sm:px-5 sm:text-sm">
       {count > 0 ? <ShoppingBag aria-hidden="true" className="size-5 shrink-0" /> : <ClipboardList aria-hidden="true" className="size-5 shrink-0" />}
       {count > 0 ? <span>مشاهده سفارش‌های شما <span className="block text-xs opacity-90 sm:inline">· {price(total)}</span></span> : 'پیگیری سفارش'}
       {count > 0 && <span className="rounded-full bg-white/90 px-1.5 py-0.5 text-stone-950">{count.toLocaleString('fa-IR')}</span>}
      </button>
     ) : <span />}
     <button type="button" aria-label="باز کردن دستیار منو" aria-haspopup="dialog" style={accent} onClick={() => setPanel('chat')}
      className="pointer-events-auto grid size-14 shrink-0 place-items-center rounded-full shadow-lg ring-4 ring-white transition-transform hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 sm:size-16">
      <span aria-hidden="true" dir="ltr" className="flex items-center gap-0.5 text-xs font-black"><Sparkles className="size-4" /> AI</span>
     </button>
    </div>
   )}
   {panel === 'cart' && <MenuCart items={cartItems} products={products} total={total} busy={busy} pending={!!pending}
    canEdit={canEdit} canSubmit={canSubmit} unavailable={unavailable} error={error} tableNumber={session === 'valid' ? tableNumber : null} counter={!orderCode} accent={accent}
    sessionMessage={sessionMessages[session]} onChange={change} onClose={() => setPanel(null)} onSubmit={() => void submit()} />}
   {selectedProduct && restaurant && <MenuProductDetails key={selectedProduct._id} product={selectedProduct}
    showImages={restaurant.theme.showImages !== false} quantity={cart[selectedProduct._id] ?? 0}
    canAdd={canAddProduct(selectedProduct)} canRemove={canEdit} accent={accent}
    onChange={delta => change(selectedProduct._id, delta)} onClose={() => setPanel(null)} />}
   {panel === 'orders' && <OrderTracking orders={orders} notice={notice} onClose={() => setPanel(null)} onRefresh={() => void refreshOrders()} />}
   <MenuChat open={panel === 'chat'} onClose={() => setPanel(null)} products={products} slug={slug} aiAvailable={restaurant?.chatAvailable === true} />
  </main>
 );
}
