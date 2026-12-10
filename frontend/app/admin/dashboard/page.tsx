'use client';
import { useState } from 'react';
import { useProtectedPage } from '@/hooks/useProtectedPage';
import { useResource } from '@/hooks/useResource';
import { restaurantsAPI } from '@/lib/api/restaurantsAPI';
import type { ManagedRestaurant, User } from '@/types';
import { ErrorBanner, Notice, secondaryClass } from '@/components/phase1/ui';
import OrdersPanel from '@/components/dashboard/OrdersPanel';
import TablesPanel from '@/components/dashboard/TablesPanel';
import ProductsPanel from '@/components/dashboard/ProductsPanel';
import StaffPanel from '@/components/dashboard/StaffPanel';
import ThemePanel from '@/components/dashboard/ThemePanel';
const tabs=[{id:'orders',label:'سفارش‌ها'},{id:'tables',label:'میزها'},{id:'products',label:'محصولات'},{id:'staff',label:'کارکنان'},{id:'theme',label:'ظاهر منو'}] as const;
function TenantDashboard({user}:{user:User}){
 const restaurant=useResource<ManagedRestaurant|null>(restaurantsAPI.me,null);const [tab,setTab]=useState<typeof tabs[number]['id']>('orders');const canEdit=user.role==='owner'||user.role==='manager';
 if(restaurant.loading)return <Notice>در حال دریافت مجموعه…</Notice>;
 if(restaurant.error||!restaurant.data)return <><ErrorBanner message={restaurant.error||'مجموعه یافت نشد.'}/><button className={secondaryClass} onClick={()=>void restaurant.reload()}>تلاش مجدد</button></>;
 const r=restaurant.data;
 return <><header className="flex flex-wrap justify-between gap-3 items-center"><h1 className="min-w-0 break-words text-3xl font-bold">{r.name}</h1><a className={secondaryClass} href={`/menu/${encodeURIComponent(r.slug)}`} target="_blank" rel="noreferrer">مشاهده منو</a></header><nav aria-label="بخش‌های مدیریت" className="flex gap-2 overflow-x-auto pb-2">{tabs.filter(t=>canEdit||t.id==='orders'||t.id==='tables').map(t=><button key={t.id} aria-current={tab===t.id?'page':undefined} className={`${secondaryClass} whitespace-nowrap ${tab===t.id?'bg-stone-900 text-white hover:bg-stone-800':''}`} onClick={()=>setTab(t.id)}>{t.label}</button>)}</nav>
 {/* Keep operational panels mounted so temporary table links and drafts survive switching tabs. */}
 <div hidden={tab!=='orders'}><OrdersPanel/></div><div hidden={tab!=='tables'}><TablesPanel slug={r.slug} canEdit={canEdit}/></div>{canEdit&&<><div hidden={tab!=='products'}><ProductsPanel/></div><div hidden={tab!=='staff'}><StaffPanel owner={user.role==='owner'}/></div><div hidden={tab!=='theme'}><ThemePanel restaurant={r} onSaved={updated=>restaurant.replace(()=>updated)}/></div></>}
 </>;
}
export default function Dashboard(){const auth=useProtectedPage('tenant');return <main dir="rtl" className="min-h-screen bg-stone-100 p-4 text-stone-900 md:p-8"><div className="mx-auto max-w-6xl space-y-5"><header className="flex justify-between gap-2 items-center"><p className="text-sm text-stone-500">پنل مجموعه {auth.user?`· ${auth.user.username}`:''}</p><button className={secondaryClass} disabled={auth.loggingOut} onClick={()=>void auth.logout()}>خروج</button></header><ErrorBanner message={auth.error}/>{auth.loading?<Notice>در حال بررسی دسترسی…</Notice>:auth.user?<TenantDashboard key={auth.user.id} user={auth.user}/>:<><button className={secondaryClass} onClick={auth.retry}>تلاش مجدد</button><a className="mr-3 underline" href="/admin/login">ورود</a></>}</div></main>;}
