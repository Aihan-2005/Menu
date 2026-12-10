'use client';

import { useRef, useState, type FormEvent } from 'react';
import Image from 'next/image';
import { ArrowRight, Eye, EyeOff, ShieldCheck, Utensils } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { authAPI, platformAuthAPI, messageOf } from '@/lib/api';
import { Field, ErrorBanner, inputClass } from '@/components/phase1/ui';
import { dashboardPrimary } from '@/components/dashboard/dashboardUI';
import { vazirmatn } from '@/fonts/vazirmatn';

export default function LoginForm({ platform = false }: { platform?: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const lock = useRef(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (lock.current) return;
    if (new TextEncoder().encode(password).length > 72) {
      setError('رمز عبور معتبر نیست.');
      return;
    }
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      await (platform ? platformAuthAPI : authAPI).login(email, password);
      setPassword('');
      router.replace(platform ? '/super-admin' : '/admin/dashboard');
    } catch (error) { setError(messageOf(error)); }
    finally { lock.current = false; setBusy(false); }
  }

  return (
    <main className={`${vazirmatn.className} grid min-h-dvh place-items-center bg-[#f7f5ef] p-3 text-stone-900 sm:p-6`}>
      <div className="grid w-full max-w-4xl overflow-hidden rounded-[2rem] border border-[#e7ded2] bg-white shadow-[0_20px_70px_#35291414] md:grid-cols-2">
        <div className="p-5 sm:p-9 lg:p-12">
          <a className="mb-7 flex w-fit items-center gap-1 rounded-lg text-sm font-bold text-[#284435] hover:underline" href="/">
            <ArrowRight aria-hidden="true" className="size-4" /> صفحهٔ اصلی
          </a>
          <span className="grid size-11 place-items-center rounded-xl bg-[#e3ebe1] text-[#1d3d30]">{platform ? <ShieldCheck aria-hidden="true" className="size-5" /> : <Utensils aria-hidden="true" className="size-5" />}</span>
          <h1 className="mb-6 mt-4 text-3xl font-black leading-tight">{platform ? 'ورود به مدیریت مرکزی' : 'ورود به پنل مدیریت'}</h1>
          <form onSubmit={submit} className="space-y-4">
            <ErrorBanner message={error} />
            <Field label="ایمیل"><input dir="ltr" className={`${inputClass} min-h-12`} type="email" autoComplete="username"
              maxLength={254} required disabled={busy} value={email} onChange={event => setEmail(event.target.value)} /></Field>
            <div className="relative">
              <Field label="رمز عبور"><input dir="ltr" className={`${inputClass} min-h-12 pr-12`} type={visible ? 'text' : 'password'}
                autoComplete="current-password" maxLength={72} required disabled={busy} value={password} onChange={event => setPassword(event.target.value)} /></Field>
              <button type="button" className="absolute bottom-0.5 right-0.5 grid size-11 place-items-center rounded-lg text-stone-600 hover:bg-stone-100"
                aria-label={visible ? 'پنهان کردن رمز عبور' : 'نمایش رمز عبور'} onClick={() => setVisible(!visible)}>
                {visible ? <EyeOff className="size-[18px]" aria-hidden="true" /> : <Eye className="size-[18px]" aria-hidden="true" />}
              </button>
            </div>
            <button className={`${dashboardPrimary} min-h-12 w-full`} disabled={busy}>{busy ? 'در حال ورود…' : 'ورود'}</button>
          </form>
        </div>
        {platform ? (
          <div className="hidden items-center bg-[#162921] p-10 text-white md:grid">
            <div className="space-y-3">
              <ShieldCheck aria-hidden="true" className="size-10 text-[#cfe3d3]" />
              <p className="text-2xl font-black">مدیریت مجموعه‌ها</p>
              <p className="text-sm leading-7 text-[#d8e7dc]">کنترل دسترسی سرویس AI، کلیدهای اختصاصی و اعتبار رستوران‌ها.</p>
            </div>
          </div>
        ) : <div className="relative hidden bg-[#382a1e] md:block">
          <Image src="/images/menu-cover.webp" alt="" fill sizes="(min-width: 900px) 448px, 48vw" className="object-cover" />
        </div>}
      </div>
    </main>
  );
}
