import axios from 'axios';
import type { Order, Product, Restaurant } from '@/types';
const publicApi = axios.create({ baseURL: '/api/public', timeout: 15000 });
const checkoutPath = (slug: string, code: string) =>
    code ? `/${encodeURIComponent(slug)}/tables/${encodeURIComponent(code)}/orders` : `/${encodeURIComponent(slug)}/orders`;
const sessionHeaders = (code: string, token: string) => code
    ? { 'X-Table-Session': token } : { 'X-Guest-Session': token };

export const publicAPI = {
    menu: async (slug: string) => (await publicApi.get<{
        restaurant: Restaurant;
        products: Product[];
    }>(`/${encodeURIComponent(slug)}`)).data,
    orders: async (slug: string, code: string, token: string) => {
        const response = await publicApi.get<Order[]>(checkoutPath(slug, code), { headers: sessionHeaders(code, token) });
        const tableNumber = Number(response.headers['x-table-number']);
        return { orders: response.data, tableNumber: Number.isInteger(tableNumber) && tableNumber > 0 ? tableNumber : null };
    },
    chat: async (slug: string, question: string, history: { role: 'user' | 'assistant'; text: string }[]) =>
        (await publicApi.post<{ answer: string }>(`/${encodeURIComponent(slug)}/chat`, { question, history })).data,
    create: async (slug: string, code: string, token: string, key: string, items: {
        productId: string;
        quantity: number;
    }[]) => (await publicApi.post<Order>(checkoutPath(slug, code), { items }, { headers: { ...sessionHeaders(code, token), 'Idempotency-Key': key } })).data,
};
