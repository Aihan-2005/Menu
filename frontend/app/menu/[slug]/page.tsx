'use client';
import { useEffect, useState, useRef, useMemo } from 'react';
import type { Restaurant, Product, Order } from '@/types';
import { publicAPI } from '@/lib/api/publicAPI';
import { messageOf } from '@/lib/api';
import { ErrorBanner, price, buttonClass, secondaryClass } from '@/components/phase1/ui';
const categories: Record<Product['category'], string> = { drinks: 'نوشیدنی', cakes: 'کیک', tea: 'چای', food: 'غذا', desserts: 'دسر' };
export default function Menu({ params }: {
    params: {
        slug: string;
    };
}) {
    const slug = params.slug;
    const [restaurant, setRestaurant] = useState<Restaurant | null>(null), [products, setProducts] = useState<Product[]>([]), [cart, setCart] = useState<Record<string, number>>({}), [code, setCode] = useState(''), [token, setToken] = useState(''), [sessionValid, setSessionValid] = useState(false), [orders, setOrders] = useState<Order[]>([]), [error, setError] = useState(''), [busy, setBusy] = useState(false);
    const pending = useRef<{
        fingerprint: string;
        key: string;
    } | null>(null);
    const inFlight = useRef(false);
    useEffect(() => { let active = true; setRestaurant(null); setProducts([]); setError(''); setCart({}); setOrders([]); setSessionValid(false); pending.current = null; const qr = new URLSearchParams(location.search).get('table') ?? ''; const fragment = new URLSearchParams(location.hash.slice(1)).get('session'); const storageKey = `table-session:${slug}:${qr}`; let session = fragment ?? ''; try {
        if (fragment)
            sessionStorage.setItem(storageKey, fragment);
        else
            session = sessionStorage.getItem(storageKey) ?? '';
    }
    catch { } if (fragment)
        history.replaceState(null, '', location.pathname + location.search); setCode(qr); setToken(session); publicAPI.menu(slug).then(data => { if (active) {
        setRestaurant(data.restaurant);
        setProducts(data.products);
    } }).catch(e => { if (active)
        setError(messageOf(e)); }); return () => { active = false; }; }, [slug]);
    useEffect(() => { if (!code || !token)
        return; let active = true; let running = false; const load = async () => { if (running)
        return; running = true; try {
        const data = await publicAPI.orders(slug, code, token);
        if (active) {
            setOrders(data);
            setSessionValid(true);
        }
    }
    catch (e) {
        if (active) {
            setSessionValid(false);
            setError(messageOf(e));
        }
    }
    finally {
        running = false;
    } }; void load(); const timer = setInterval(load, 10000); return () => { active = false; clearInterval(timer); }; }, [slug, code, token]);
    const selected = useMemo(() => products.filter(p => cart[p._id] > 0).map(p => ({ productId: p._id, quantity: cart[p._id] })), [cart, products]);
    const total = products.reduce((s, p) => s + p.price * (cart[p._id] ?? 0), 0);
    const change = (id: string, n: number) => { if (inFlight.current)
        return; setCart(old => ({ ...old, [id]: Math.max(0, Math.min(20, (old[id] ?? 0) + n)) })); };
    async function submit() { if (!sessionValid || !selected.length || inFlight.current)
        return; inFlight.current = true; setBusy(true); setError(''); const fingerprint = JSON.stringify(selected); if (pending.current?.fingerprint !== fingerprint)
        pending.current = { fingerprint, key: crypto.randomUUID() }; try {
        const order = await publicAPI.create(slug, code, token, pending.current.key, selected);
        setOrders(old => [order, ...old.filter(o => o._id !== order._id)]);
        setCart({});
        pending.current = null;
    }
    catch (e) {
        setError(messageOf(e));
    }
    finally {
        inFlight.current = false;
        setBusy(false);
    } }
    return <main dir="rtl" className="min-h-screen bg-stone-100 text-stone-900"><header style={{ background: restaurant?.theme.primaryColor ?? '#79543c' }} className="p-8 text-white"><div className="mx-auto max-w-4xl"><p className="text-sm opacity-90">منوی دیجیتال</p><h1 className="text-3xl font-bold">{restaurant?.name ?? 'منو'}</h1></div></header><div className="mx-auto max-w-4xl space-y-5 p-4"><ErrorBanner message={error}/>{!restaurant ? <p>در حال دریافت منو…</p> : <>{!sessionValid && <p className="rounded-xl border bg-white p-3 text-sm">برای ثبت سفارش، لینک موقت میز را از گارسون دریافت کنید. مشاهده منو آزاد است.</p>}{Object.entries(categories).map(([id, title]) => { const list = products.filter(p => p.category === id); return list.length ? <section key={id}><h2 className="mb-3 text-lg font-bold">{title}</h2><div className={`grid gap-3 ${restaurant.theme.template === 'cafe-minimal' ? 'sm:grid-cols-2' : 'grid-cols-1'}`}>{list.map(p => <article className="rounded-2xl bg-white p-4 shadow-sm" key={p._id}><h3 className="font-bold">{p.name}</h3><p className="my-2 text-sm text-stone-600">{p.description}</p><div className="flex flex-wrap items-center justify-between gap-2"><strong>{price(p.price)}</strong><div className="flex items-center gap-2"><button className={secondaryClass} disabled={busy || !cart[p._id]} onClick={() => change(p._id, -1)}>−</button><span>{cart[p._id] ?? 0}</span><button className={secondaryClass} disabled={busy || (cart[p._id] ?? 0) >= 20} onClick={() => change(p._id, 1)}>+</button></div></div></article>)}</div></section> : null; })}<section className="sticky bottom-2 rounded-2xl border bg-white p-4 shadow-lg flex flex-wrap items-center justify-between gap-3"><div>جمع سبد: <strong>{price(total)}</strong></div><button className={buttonClass} disabled={busy || !sessionValid || !selected.length} onClick={submit}>{busy ? 'در حال ثبت…' : 'ثبت سفارش'}</button></section>{sessionValid && orders.length > 0 && <section className="rounded-2xl bg-white p-4"><h2 className="font-bold mb-3">سفارش‌های این نشست</h2>{orders.map(o => <div className="border-t py-2 text-sm" key={o._id}>{o._id.slice(-6)} · {({ pending: 'جدید', preparing: 'در حال آماده‌سازی', served: 'تحویل شده', closed: 'بسته' })[o.status]} · {price(o.totalAmount)}</div>)}</section>}</>}</div></main>;
}
