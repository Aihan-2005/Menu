'use client';
import { useEffect, useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import api, { authAPI, messageOf } from '@/lib/api';
import type { Restaurant, RestaurantType } from '@/types';
import { Field, Panel, ErrorBanner, inputClass, buttonClass, secondaryClass } from '@/components/phase1/ui';
const blank = { name: '', slug: '', type: 'cafe' as RestaurantType, username: '', email: '', password: '' };
export default function SuperAdmin() {
    const router = useRouter();
    const [restaurants, setRestaurants] = useState<Restaurant[]>([]), [form, setForm] = useState(blank), [ready, setReady] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState('');
    const load = async () => setRestaurants((await api.get<Restaurant[]>('/super-admin/restaurants')).data);
    useEffect(() => { let active = true; (async () => { try {
        const user = await authAPI.getMe();
        if (!active)
            return;
        if (user.role !== 'super_admin') {
            router.replace('/admin/dashboard');
            return;
        }
        await load();
        if (active)
            setReady(true);
    }
    catch (e) {
        if (active) {
            setError(messageOf(e));
            router.replace('/admin/login');
        }
    } })(); return () => { active = false; }; }, [router]);
    async function create(e: FormEvent) { e.preventDefault(); if (busy)
        return; setBusy(true); setError(''); try {
        await api.post('/super-admin/restaurants', { name: form.name, slug: form.slug, type: form.type, owner: { username: form.username, email: form.email, password: form.password } });
        setForm(blank);
        await load();
    }
    catch (e) {
        setError(messageOf(e));
    }
    finally {
        setBusy(false);
    } }
    async function toggle(r: Restaurant) { if (busy)
        return; setBusy(true); setError(''); try {
        await api.patch(`/super-admin/restaurants/${r._id}/status`, { isActive: !r.isActive });
        await load();
    }
    catch (e) {
        setError(messageOf(e));
    }
    finally {
        setBusy(false);
    } }
    async function logout() { try {
        await authAPI.logout();
        router.replace('/admin/login');
    }
    catch (e) {
        setError(messageOf(e));
    } }
    return <main dir="rtl" className="min-h-screen bg-stone-100 p-4 text-stone-900 md:p-8"><div className="mx-auto max-w-6xl space-y-5"><header className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm text-stone-500">Smart Menu / Platform</p><h1 className="text-3xl font-bold">مدیریت مرکزی</h1></div><button className={secondaryClass} onClick={logout}>خروج</button></header><ErrorBanner message={error}/>{!ready ? <p>در حال بررسی دسترسی…</p> : <><div className="grid grid-cols-2 gap-3"><Panel title="مجموعه‌ها"><p className="text-3xl font-bold">{restaurants.length}</p></Panel><Panel title="فعال"><p className="text-3xl font-bold">{restaurants.filter(r => r.isActive).length}</p></Panel></div><Panel title="ایجاد مجموعه و مالک"><form onSubmit={create} className="grid gap-3 md:grid-cols-2">{([{ key: 'name', label: 'نام مجموعه' }, { key: 'slug', label: 'شناسه انگلیسی آدرس' }, { key: 'username', label: 'نام کاربری مالک' }, { key: 'email', label: 'ایمیل مالک' }, { key: 'password', label: 'رمز اولیه مالک' }] as const).map(f => <Field key={f.key} label={f.label}><input className={inputClass} type={f.key === 'password' ? 'password' : f.key === 'email' ? 'email' : 'text'} minLength={f.key === 'password' ? 12 : undefined} autoComplete={f.key === 'password' ? 'new-password' : undefined} value={form[f.key]} required onChange={e => setForm(old => ({ ...old, [f.key]: e.target.value }))}/></Field>)}<Field label="نوع مجموعه"><select className={inputClass} value={form.type} onChange={e => setForm(old => ({ ...old, type: e.target.value as RestaurantType }))}><option value="cafe">کافه</option><option value="restaurant">رستوران</option><option value="fast-food">فست فود</option></select></Field><button className={buttonClass} disabled={busy}>ایجاد مجموعه</button></form></Panel><Panel title="مجموعه‌های ثبت‌شده"><div className="divide-y divide-stone-100">{restaurants.map(r => <div key={r._id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><strong>{r.name}</strong><p dir="ltr" className="text-sm text-stone-500">{r.slug} · {r.type}</p></div><div className="flex items-center gap-2"><a className="underline" href={`/menu/${r.slug}`} target="_blank" rel="noreferrer">منو</a><button className={secondaryClass} onClick={() => toggle(r)} disabled={busy}>{r.isActive ? 'غیرفعال‌سازی' : 'فعال‌سازی'}</button></div></div>)}</div></Panel></>}</div></main>;
}
