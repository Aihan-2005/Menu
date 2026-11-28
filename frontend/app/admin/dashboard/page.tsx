'use client';
import { useEffect, useState, FormEvent, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import api, { authAPI, messageOf } from '@/lib/api';
import { productsAPI } from '@/lib/api/productsAPI';
import { ordersAPI } from '@/lib/api/ordersAPI';
import { tablesAPI } from '@/lib/api/tablesAPI';
import type { Restaurant, User, Product, Table, Order, OrderStatus } from '@/types';
import { Field, Panel, ErrorBanner, inputClass, buttonClass, secondaryClass, price } from '@/components/phase1/ui';
const productBlank = { name: '', description: '', category: 'drinks' as Product['category'], price: 0 };
const transitions: Partial<Record<OrderStatus, OrderStatus>> = { pending: 'preparing', preparing: 'served', served: 'closed' };
const statusLabel = { pending: 'جدید', preparing: 'در حال آماده‌سازی', served: 'تحویل شده', closed: 'بسته' };
export default function Dashboard() {
    const router = useRouter();
    const [user, setUser] = useState<User | null>(null), [restaurant, setRestaurant] = useState<Restaurant | null>(null), [products, setProducts] = useState<Product[]>([]), [tables, setTables] = useState<Table[]>([]), [orders, setOrders] = useState<Order[]>([]), [error, setError] = useState(''), [busy, setBusy] = useState(false), [p, setP] = useState(productBlank), [tableNumber, setTableNumber] = useState(1), [capacity, setCapacity] = useState(4), [links, setLinks] = useState<Record<string, string>>({});
    const canEdit = user?.role === 'owner' || user?.role === 'manager';
    const load = useCallback(async (edit: boolean) => { const [r, t, o, items] = await Promise.all([api.get<Restaurant>('/restaurants/me'), tablesAPI.getAll(), ordersAPI.getAll(), edit ? productsAPI.getAll() : Promise.resolve([])]); setRestaurant(r.data); setTables(t); setOrders(o); setProducts(items); }, []);
    useEffect(() => { let active = true; (async () => { try {
        const u = await authAPI.getMe();
        if (!active)
            return;
        if (u.role === 'super_admin') {
            router.replace('/super-admin');
            return;
        }
        await load(u.role === 'owner' || u.role === 'manager');
        if (active)
            setUser(u);
    }
    catch (e) {
        if (active)
            setError(messageOf(e));
    } })(); return () => { active = false; }; }, [router, load]);
    useEffect(() => { if (!user)
        return; let active = true; let running = false; const timer = setInterval(async () => { if (running)
        return; running = true; try {
        const data = await ordersAPI.getAll();
        if (active)
            setOrders(data);
    }
    catch (e) {
        if (active)
            setError(messageOf(e));
    }
    finally {
        running = false;
    } }, 10000); return () => { active = false; clearInterval(timer); }; }, [user]);
    async function action(work: () => Promise<unknown>) { if (busy)
        return; setBusy(true); setError(''); try {
        await work();
        await load(!!canEdit);
    }
    catch (e) {
        setError(messageOf(e));
    }
    finally {
        setBusy(false);
    } }
    function addProduct(e: FormEvent) { e.preventDefault(); void action(async () => { await productsAPI.create(p); setP(productBlank); }); }
    function addTable(e: FormEvent) { e.preventDefault(); void action(async () => { await tablesAPI.create({ tableNumber, capacity }); setTableNumber(n => n + 1); }); }
    const open = (t: Table) => action(async () => { const result = await tablesAPI.openSession(t._id); const url = `${window.location.origin}/menu/${restaurant!.slug}?table=${result.qrCode}#session=${result.token}`; setLinks(old => ({ ...old, [t._id]: url })); });
    const close = (t: Table) => action(async () => { await tablesAPI.closeSession(t._id); setLinks(old => { const next = { ...old }; delete next[t._id]; return next; }); });
    const logout = async () => { try {
        await authAPI.logout();
        router.replace('/admin/login');
    }
    catch (e) {
        setError(messageOf(e));
    } };
    return <main dir="rtl" className="min-h-screen bg-stone-100 p-4 text-stone-900 md:p-8"><div className="mx-auto max-w-6xl space-y-5"><header className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm text-stone-500">پنل مجموعه · {user?.role}</p><h1 className="text-3xl font-bold">{restaurant?.name ?? 'مدیریت سفارش‌ها'}</h1></div><div className="flex gap-2">{restaurant && <a className={secondaryClass} href={`/menu/${restaurant.slug}`} target="_blank" rel="noreferrer">منو</a>}<button onClick={logout} className={secondaryClass}>خروج</button></div></header><ErrorBanner message={error}/>{!user ? <a href="/admin/login" className="underline">بازگشت به ورود</a> : <><Panel title="سفارش‌های باز"><div className="grid gap-3 md:grid-cols-2">{orders.length === 0 && <p>سفارشی وجود ندارد.</p>}{orders.map(o => <article key={o._id} className="rounded-xl border p-4 space-y-2"><div className="flex justify-between"><strong>میز {o.tableNumber}</strong><span>{statusLabel[o.status]}</span></div>{o.items.map(i => <p key={i.productId} className="text-sm">{i.productName} × {i.quantity}</p>)}<strong className="block">{price(o.totalAmount)}</strong>{transitions[o.status] && <button className={buttonClass} disabled={busy} onClick={() => action(() => ordersAPI.updateStatus(o._id, transitions[o.status]!))}>تغییر به {statusLabel[transitions[o.status]!]}</button>}</article>)}</div></Panel><Panel title="میزها و نشست سفارش‌گیری">{canEdit && <form onSubmit={addTable} className="mb-4 grid grid-cols-2 items-end gap-3 md:grid-cols-3"><Field label="شماره میز"><input type="number" min="1" required className={inputClass} value={tableNumber} onChange={e => setTableNumber(Number(e.target.value))}/></Field><Field label="ظرفیت"><input type="number" min="1" max="20" required className={inputClass} value={capacity} onChange={e => setCapacity(Number(e.target.value))}/></Field><button className={buttonClass} disabled={busy}>افزودن میز</button></form>}<div className="space-y-3">{tables.map(t => { const active = t.sessionExpiresAt && new Date(t.sessionExpiresAt).getTime() > Date.now(); return <div key={t._id} className="rounded-xl border p-3 space-y-2"><div className="flex flex-wrap gap-2 items-center"><strong>میز {t.tableNumber}</strong><span className="text-sm text-stone-500">{active ? 'نشست باز' : 'بدون نشست'}</span><button className={secondaryClass} disabled={busy || !t.isActive || !!active} onClick={() => open(t)}>شروع نشست</button><button className={secondaryClass} disabled={busy || !active} onClick={() => close(t)}>پایان نشست</button><a className="text-sm underline" href={`/menu/${restaurant!.slug}?table=${t.qrCode}`} target="_blank" rel="noreferrer">منوی ثابت</a></div>{links[t._id] && <Field label="لینک موقت مشتری (فقط همین نشست)"><input dir="ltr" className={inputClass} readOnly value={links[t._id]} onFocus={e => e.target.select()}/></Field>}</div>; })}</div></Panel>{canEdit && <Panel title="محصولات — نسخه پایه"><form onSubmit={addProduct} className="grid gap-3 md:grid-cols-2"><Field label="نام"><input required className={inputClass} value={p.name} onChange={e => setP({ ...p, name: e.target.value })}/></Field><Field label="توضیحات"><input required className={inputClass} value={p.description} onChange={e => setP({ ...p, description: e.target.value })}/></Field><Field label="دسته"><select className={inputClass} value={p.category} onChange={e => setP({ ...p, category: e.target.value as Product['category'] })}>{['drinks', 'cakes', 'tea', 'food', 'desserts'].map(c => <option key={c}>{c}</option>)}</select></Field><Field label="قیمت (تومان)"><input required type="number" min="0" step="1" className={inputClass} value={p.price} onChange={e => setP({ ...p, price: Number(e.target.value) })}/></Field><button className={buttonClass} disabled={busy}>افزودن محصول</button></form><div className="mt-4 divide-y">{products.map(item => <div key={item._id} className="flex flex-wrap items-center justify-between gap-2 py-3"><span>{item.name} · {price(item.price)}</span><button className={secondaryClass} disabled={busy} onClick={() => action(() => productsAPI.update(item._id, { isAvailable: !item.isAvailable }))}>{item.isAvailable ? 'ناموجود کردن' : 'موجود کردن'}</button></div>)}</div></Panel>}</>}</div></main>;
}
