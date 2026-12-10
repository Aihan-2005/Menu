'use client';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { authAPI, platformAuthAPI, sessionEvents, messageOf, statusOf } from '@/lib/api';
import type { User } from '@/types';
export function useProtectedPage(kind: 'tenant' | 'platform') {
  const router = useRouter();
  const client = kind === 'platform' ? platformAuthAPI : authAPI;
  const loginPath = kind === 'platform' ? '/super-admin/login' : '/admin/login';
  const event = sessionEvents[kind];
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [loggingOut, setLoggingOut] = useState(false);
  const retry = useCallback(() => setAttempt(n => n + 1), []);
  useEffect(() => {
    let active = true;
    setLoading(true); setError(''); setUser(null);
    const changed = () => { if (active) { setUser(null); router.replace(loginPath); } };
    window.addEventListener(event, changed);
    client.getMe().then(u => {
      if (!active) return;
      if ((u.role === 'super_admin') !== (kind === 'platform')) { router.replace(loginPath); return; }
      setUser(u);
    }).catch(e => {
      if (!active) return;
      if (statusOf(e) === 401 || statusOf(e) === 403) router.replace(loginPath);
      else setError(messageOf(e));
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; window.removeEventListener(event, changed); };
  }, [attempt, kind, router, client, event, loginPath]);
  const logout = async () => {
    if (loggingOut) return;
    setLoggingOut(true); setError(''); setUser(null);
    try { await client.logout(); router.replace(loginPath); }
    catch (e) { setError(`خروج از سرور تأیید نشد. دوباره خروج را بزنید. ${messageOf(e)}`); }
    finally { setLoggingOut(false); }
  };
  return { user, loading, error, retry, logout, loggingOut };
}
