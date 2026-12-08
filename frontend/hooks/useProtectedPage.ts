'use client';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { authAPI, messageOf, statusOf } from '@/lib/api';
import type { User } from '@/types';
export function useProtectedPage(kind: 'tenant' | 'platform') {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [loggingOut, setLoggingOut] = useState(false);
  const retry = useCallback(() => setAttempt(n => n + 1), []);
  useEffect(() => {
    let active = true;
    setLoading(true); setError(''); setUser(null);
    const changed = () => { if (active) { setUser(null); router.replace('/admin/login'); } };
    window.addEventListener('smartmenu-session-changed', changed);
    authAPI.getMe().then(u => {
      if (!active) return;
      if (u.role === 'super_admin' && kind === 'tenant') { router.replace('/super-admin'); return; }
      if (u.role !== 'super_admin' && kind === 'platform') { router.replace('/admin/dashboard'); return; }
      setUser(u);
    }).catch(e => {
      if (!active) return;
      if (statusOf(e) === 401) router.replace('/admin/login');
      else setError(messageOf(e));
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; window.removeEventListener('smartmenu-session-changed', changed); };
  }, [attempt, kind, router]);
  const logout = async () => {
    if (loggingOut) return;
    setLoggingOut(true); setError(''); setUser(null);
    try { await authAPI.logout(); router.replace('/admin/login'); }
    catch (e) { setError(`خروج از سرور تأیید نشد. دوباره خروج را بزنید. ${messageOf(e)}`); }
    finally { setLoggingOut(false); }
  };
  return { user, loading, error, retry, logout, loggingOut };
}
