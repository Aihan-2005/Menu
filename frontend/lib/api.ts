import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import type { User } from '@/types';

const options = { baseURL: '/api', withCredentials: true, timeout: 15000 };
export const sessionEvents = {
  tenant: 'smartmenu-tenant-session-changed',
  platform: 'smartmenu-platform-session-changed',
} as const;

function createClient(scope: keyof typeof sessionEvents) {
  const authPath = scope === 'platform' ? '/auth/platform' : '/auth';
  const api = axios.create(options);
  const sessionApi = axios.create(options);
  let accessToken: string | null = null;
  let epoch = 0;
  let refreshTask: { epoch: number; promise: Promise<string> } | null = null;
  let queue: Promise<unknown> = Promise.resolve();
  let changing = false;
  let identityBlocked = false;
  const identityKey = `smartmenu-${scope}-auth-revision`;
  function readIdentity(): string | null {
    try { return typeof window === 'undefined' ? null : localStorage.getItem(identityKey); } catch { return null; }
  }
  let identity = readIdentity();
  function detectIdentityChange() {
    const latest = readIdentity();
    if (latest !== identity) {
      identity = latest;
      identityBlocked = true;
      invalidate();
      if (typeof window !== 'undefined') window.dispatchEvent(new Event(sessionEvents[scope]));
      return true;
    }
    return false;
  }
  function publishIdentityChange() {
    try { identity = `${Date.now()}-${crypto.getRandomValues(new Uint32Array(2)).join('-')}`; localStorage.setItem(identityKey, identity); }
    catch { identity = readIdentity(); }
    notifyIdentityChanged();
  }

  // Serialize cookie mutations in this tab, and across tabs where Web Locks is available.
  function serialize<T>(work: () => Promise<T>): Promise<T> {
    const run = async () => typeof navigator !== 'undefined' && navigator.locks
      ? navigator.locks.request(`smartmenu-${scope}-auth-cookie`, work)
      : work();
    const task = queue.then(run, run);
    queue = task.catch(() => undefined);
    return task;
  }
  function invalidate() { epoch++; accessToken = null; }
  const channel = typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined'
    ? new BroadcastChannel(`smartmenu-${scope}-auth`) : null;
  channel?.addEventListener('message', event => {
    if (event.data === 'identity-changed') {
      if (!detectIdentityChange() && readIdentity() === null) { identityBlocked = true; invalidate(); window.dispatchEvent(new Event(sessionEvents[scope])); }
    }
  });
  function notifyIdentityChanged() { channel?.postMessage('identity-changed'); }
  if (typeof window !== 'undefined') window.addEventListener('storage', event => { if (event.key === identityKey) detectIdentityChange(); });
  function refresh(): Promise<string> {
    if (detectIdentityChange()) return Promise.reject(new Error('نشست تغییر کرده است.'));
    const current = epoch;
    if (changing || identityBlocked) return Promise.reject(new Error('نشست در حال تغییر است.'));
    if (refreshTask?.epoch === current) return refreshTask.promise;
    const promise = serialize(async () => {
      if (detectIdentityChange() || current !== epoch || changing) throw new Error('نشست تغییر کرده است.');
      try {
        const { data } = await sessionApi.post<{ accessToken: string }>(`${authPath}/refresh`);
        if (detectIdentityChange() || current !== epoch || changing) throw new Error('نشست تغییر کرده است.');
        accessToken = data.accessToken;
        return data.accessToken;
      } catch (error) {
        if (current === epoch && statusOf(error) === 401) accessToken = null;
        throw error;
      }
    });
    refreshTask = { epoch: current, promise };
    void promise.finally(() => { if (refreshTask?.promise === promise) refreshTask = null; }).catch(() => undefined);
    return promise;
  }
  type RetryConfig = InternalAxiosRequestConfig & { _epoch?: number; _retried?: boolean; _sentToken?: string | null };
  api.interceptors.request.use(async raw => {
    const config = raw as RetryConfig;
    if (detectIdentityChange() || identityBlocked || changing || (config._epoch !== undefined && config._epoch !== epoch)) throw new Error('نشست تغییر کرده است.');
    config._epoch = epoch;
    const token = accessToken ?? await refresh();
    if (config._epoch !== epoch || changing) throw new Error('نشست تغییر کرده است.');
    config._sentToken = token;
    config.headers.set('Authorization', `Bearer ${token}`);
    return config;
  });
  api.interceptors.response.use(response => {
    if (detectIdentityChange() || (response.config as RetryConfig)._epoch !== epoch) throw new Error('نشست تغییر کرده است.');
    return response;
  }, async (error: AxiosError) => {
    const config = error.config as RetryConfig | undefined;
    if (detectIdentityChange()) throw new Error('نشست تغییر کرده است.');
    if (error.response?.status === 401 && config && !config._retried && config._epoch === epoch && !changing) {
      config._retried = true;
      if (!accessToken || config._sentToken === accessToken) await refresh();
      if (config._epoch !== epoch || changing) throw new Error('نشست تغییر کرده است.');
      return api(config);
    }
    return Promise.reject(error);
  });
  const authAPI = {
    async login(email: string, password: string) {
      if (changing) throw new Error('نشست در حال تغییر است.');
      changing = true; invalidate();
      try {
        const data = await serialize(async () => {
          const result = (await sessionApi.post<{ accessToken: string; user: User }>(`${authPath}/login`, { email: email.trim(), password })).data;
          publishIdentityChange();
          return result;
        });
        invalidate(); identityBlocked = false; accessToken = data.accessToken;
        try { localStorage.removeItem('auth_token'); } catch { /* storage disabled */ }
        return data;
      } finally { changing = false; }
    },
    async getMe() { return (await api.get<User>(`${authPath}/me`)).data; },
    async logout() {
      if (changing) throw new Error('نشست در حال تغییر است.');
      changing = true; identityBlocked = true; invalidate();
      try { await serialize(async () => { await sessionApi.post(`${authPath}/logout`); publishIdentityChange(); }); }
      finally { changing = false; }
    },
  };
  return { api, authAPI };
}

const { api, authAPI } = createClient('tenant');
const platform = createClient('platform');
export { authAPI };
export const platformAuthAPI = platform.authAPI;
export const platformClient = platform.api;

export function statusOf(error: unknown): number | undefined {
  return axios.isAxiosError(error) ? error.response?.status : undefined;
}
const translations: Record<string, string> = {
  'Invalid credentials': 'ایمیل یا رمز عبور اشتباه است.',
  'Invalid session': 'نشست ورود منقضی شده است.',
  'Restaurant inactive': 'این مجموعه غیرفعال است.',
  'Access denied': 'دسترسی لازم را ندارید.',
  'Record already exists': 'این اطلاعات قبلاً ثبت شده‌اند.',
  'Invalid input': 'اطلاعات واردشده معتبر نیست.',
  'Menu not found': 'منو پیدا نشد یا غیرفعال است.',
  'Product unavailable': 'یکی از محصولات دیگر موجود نیست.',
  'Invalid or expired table session': 'نشست میز معتبر نیست یا منقضی شده است.',
  'Session closed': 'نشست میز بسته شده است.',
  'Table unavailable or session already open': 'میز غیرفعال است یا نشست باز دارد.',
  'AI key encryption unavailable': 'رمزنگاری کلید اختصاصی روی سرور تنظیم نشده است.',
  'AI provider key unreadable': 'کلید اختصاصی قابل خواندن نیست. آن را دوباره در مدیریت مرکزی ثبت کنید.',
  'AI credit or feature unavailable': 'سرویس این بخش غیرفعال است یا اعتبار مجموعه کافی نیست.',
  'AI insights unavailable': 'سرویس تحلیل هوش مصنوعی فعال نیست.',
  'AI insights request failed': 'پاسخ هوش مصنوعی دریافت نشد. دوباره تلاش کنید.',
  'No orders to analyze': 'برای تحلیل این بازه هنوز سفارشی ثبت نشده است.',
  'Invalid reservation time': 'زمان رزرو باید از اکنون تا یک سال آینده باشد.',
  'Table unavailable or too small': 'این میز فعال نیست یا برای تعداد مهمان کافی نیست.',
  'Reservation overlaps': 'این میز در بخشی از بازهٔ انتخاب‌شده رزرو شده است.',
  'Reservation cannot be checked in': 'ثبت حضور از ۳۰ دقیقه قبل از رزرو تا پایان بازه امکان‌پذیر است.',
  'Reservation cannot be cancelled': 'فقط رزروهای در انتظار حضور را می‌توان لغو کرد.',
  'Table session changed': 'وضعیت میز تغییر کرده است. فهرست را به‌روزرسانی کنید.',
  'Table unavailable or reservation is seated': 'میز در دسترس نیست یا مهمان رزرو هنوز سر میز است.',
  'Internal server error': 'خطای سرور؛ دوباره تلاش کنید.',
};
export function messageOf(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (!error.response) return 'ارتباط با سرور برقرار نشد. اتصال را بررسی کنید.';
    if (error.response.status === 429) return 'تعداد درخواست‌ها زیاد است. کمی بعد دوباره تلاش کنید.';
    const msg: unknown = error.response.data?.message;
    if (typeof msg === 'string') return translations[msg] ?? msg;
    return `درخواست ناموفق بود (${error.response.status}).`;
  }
  return error instanceof Error ? error.message : 'خطای ناشناخته';
}
export default api;
