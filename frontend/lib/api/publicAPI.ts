import axios from 'axios';
import type { Order, Product, Restaurant } from '@/types';
const publicApi = axios.create({ baseURL: '/api/public', timeout: 15000 });
export const publicAPI = {
    menu: async (slug: string) => (await publicApi.get<{
        restaurant: Restaurant;
        products: Product[];
    }>(`/${encodeURIComponent(slug)}`)).data,
    orders: async (slug: string, code: string, token: string) => {
        const response = await publicApi.get<Order[]>(`/${encodeURIComponent(slug)}/tables/${encodeURIComponent(code)}/orders`, { headers: { 'X-Table-Session': token } });
        const tableNumber = Number(response.headers['x-table-number']);
        return { orders: response.data, tableNumber: Number.isInteger(tableNumber) && tableNumber > 0 ? tableNumber : null };
    },
    create: async (slug: string, code: string, token: string, key: string, items: {
        productId: string;
        quantity: number;
    }[]) => (await publicApi.post<Order>(`/${encodeURIComponent(slug)}/tables/${encodeURIComponent(code)}/orders`, { items }, { headers: { 'X-Table-Session': token, 'Idempotency-Key': key } })).data,
};
