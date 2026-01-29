import api from '../api';
import { Order, OrderStatus } from '@/types';

export const ordersAPI = {
  getAll: async (status?: OrderStatus): Promise<Order[]> => {
    const { data } = await api.get('/orders', {
      params: status ? { status } : undefined,
    });
    return data;
  },

  getByTable: async (tableId: string): Promise<Order[]> => {
    const { data } = await api.get(`/orders/table/${tableId}`);
    return data;
  },

  getById: async (id: string): Promise<Order> => {
    const { data } = await api.get(`/orders/${id}`);
    return data;
  },

  create: async (
    order: Pick<Order, 'tableId' | 'items' | 'notes'>
  ): Promise<Order> => {
    const { data } = await api.post('/orders', order);
    return data;
  },

  updateStatus: async (
    id: string,
    status: OrderStatus
  ): Promise<Order> => {
    const { data } = await api.patch(`/orders/${id}/status`, { status });
    return data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/orders/${id}`);
  },
};
