'use client';
import { useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { authAPI, messageOf } from '@/lib/api';
import { Field, ErrorBanner, inputClass, buttonClass } from '@/components/phase1/ui';
export default function Login() {
    const router = useRouter();
    const [email, setEmail] = useState(''), [password, setPassword] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false);
    async function submit(e: FormEvent) { e.preventDefault(); if (busy)
        return; setBusy(true); setError(''); try {
        const { user } = await authAPI.login(email, password);
        router.replace(user.role === 'super_admin' ? '/super-admin' : '/admin/dashboard');
    }
    catch (e) {
        setError(messageOf(e));
    }
    finally {
        setBusy(false);
    } }
    return <main dir="rtl" className="min-h-screen bg-stone-100 flex items-center justify-center p-4 text-stone-900"><form onSubmit={submit} className="w-full max-w-sm space-y-5 rounded-3xl bg-white p-8 shadow-sm"><p className="text-xs tracking-widest text-stone-500">SMART MENU · CORE</p><h1 className="text-2xl font-bold">ورود به پنل مدیریت</h1><ErrorBanner message={error}/><Field label="ایمیل"><input dir="ltr" className={inputClass} type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)}/></Field><Field label="رمز عبور"><input dir="ltr" className={inputClass} type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)}/></Field><button className={`${buttonClass} w-full`} disabled={busy}>{busy ? 'در حال ورود…' : 'ورود'}</button></form></main>;
}
