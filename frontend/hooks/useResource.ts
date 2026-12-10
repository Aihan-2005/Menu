'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { messageOf, statusOf } from '@/lib/api';
import { useRouter } from 'next/navigation';
export function useResource<T>(fetcher: () => Promise<T>, initial: T, interval = 0, protectedResource: boolean | '/super-admin/login' = true) {
  const router = useRouter();
  const [data, setData] = useState(initial);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const sequence = useRef(0);
  const mounted = useRef(false);
  const pending = useRef(0);
  const reload = useCallback(async () => {
    const id = ++sequence.current;
    pending.current++;
    try {
      const result = await fetcher();
      if (mounted.current && id === sequence.current) { setData(result); setError(''); }
    } catch (e) {
      if (mounted.current && id === sequence.current) {
        setError(messageOf(e));
        if (protectedResource && statusOf(e) === 401) router.replace(typeof protectedResource === 'string' ? protectedResource : '/admin/login');
      }
    } finally {
      pending.current--;
      if (mounted.current && id === sequence.current) setLoading(false);
    }
  }, [fetcher, protectedResource, router]);
  useEffect(() => {
    mounted.current = true; setLoading(true); void reload();
    const timer = interval ? window.setInterval(() => { if (!pending.current && !document.hidden) void reload(); }, interval) : null;
    return () => { mounted.current = false; sequence.current++; if (timer !== null) clearInterval(timer); };
  }, [reload, interval]);
  // Invalidate all in-flight reads before applying a successful mutation.
  const replace = useCallback((update: (previous: T) => T) => { sequence.current++; setData(update); setError(''); setLoading(false); }, []);
  return { data, loading, error, reload, replace };
}
