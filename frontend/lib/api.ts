import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
const api = axios.create({ baseURL: '/api', withCredentials: true, timeout: 15000 });
const sessionApi = axios.create({ baseURL: '/api', withCredentials: true, timeout: 15000 });
let accessToken: string | null = null;
let refreshPromise: Promise<string> | null = null;
let generation = 0;
export const setAccessToken = (token: string | null) => { generation++; accessToken = token; };
function refresh(): Promise<string> {
    if (!refreshPromise) {
        const current = generation;
        refreshPromise = sessionApi.post<{
            accessToken: string;
        }>('/auth/refresh').then(({ data }) => {
            if (current !== generation)
                throw new Error('Session changed');
            accessToken = data.accessToken;
            return data.accessToken;
        }).catch(err => { if (current === generation)
            accessToken = null; throw err; }).finally(() => { refreshPromise = null; });
    }
    return refreshPromise;
}
api.interceptors.request.use(config => { if (accessToken)
    config.headers.Authorization = `Bearer ${accessToken}`; return config; });
type RetryConfig = InternalAxiosRequestConfig & {
    _retried?: boolean;
};
api.interceptors.response.use(r => r, async (error: AxiosError) => {
    const config = error.config as RetryConfig | undefined;
    if (error.response?.status === 401 && config && !config._retried && !config.url?.startsWith('/auth/') && !config.url?.startsWith('/public/')) {
        config._retried = true;
        const token = await refresh();
        config.headers.Authorization = `Bearer ${token}`;
        return api(config);
    }
    return Promise.reject(error);
});
export const authAPI = {
    async login(email: string, password: string) { const { data } = await sessionApi.post<{
        accessToken: string;
        user: import('@/types').User;
    }>('/auth/login', { email, password }); setAccessToken(data.accessToken); localStorage.removeItem('auth_token'); return data; },
    async getMe() { if (!accessToken)
        await refresh(); try {
        return (await api.get<import('@/types').User>('/auth/me')).data;
    }
    catch (error) {
        if (axios.isAxiosError(error) && error.response?.status === 401) {
            await refresh();
            return (await api.get<import('@/types').User>('/auth/me')).data;
        }
        throw error;
    } },
    async logout() { if (refreshPromise)
        await refreshPromise.catch(() => undefined); await sessionApi.post('/auth/logout'); setAccessToken(null); },
};
export function messageOf(error: unknown): string {
    if (axios.isAxiosError(error)) {
        const msg = error.response?.data?.message;
        return typeof msg === 'string' ? msg : error.message;
    }
    return error instanceof Error ? error.message : 'خطای ناشناخته';
}
export default api;
