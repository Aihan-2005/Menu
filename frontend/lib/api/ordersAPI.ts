import api from '../api';
import type { Order, OrderStatus } from '@/types';
export const ordersAPI = {
    getAll: async (status?: OrderStatus) => (await api.get<Order[]>('/orders', { params: status ? { status } : undefined })).data,
    getById: async (id: string) => (await api.get<Order>(`/orders/${id}`)).data,
    updateStatus: async (id: string, status: OrderStatus) => (await api.patch<Order>(`/orders/${id}/status`, { status })).data,
    delete: async (id: string) => { await api.delete(`/orders/${id}`); },
};
