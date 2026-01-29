import api from '../api';
import { Table } from '@/types';

export const tablesAPI = {
  getAll: async (): Promise<Table[]> => {
    const { data } = await api.get('/tables');
    return data;
  },

  getById: async (id: string): Promise<Table> => {
    const { data } = await api.get(`/tables/${id}`);
    return data;
  },

  getByQR: async (qrCode: string): Promise<Table> => {
    const { data } = await api.get(`/tables/qr/${qrCode}`);
    return data;
  },

  create: async (
    table: Omit<Table, '_id' | 'createdAt' | 'updatedAt'>
  ): Promise<Table> => {
    const { data } = await api.post('/tables', table);
    return data;
  },

  update: async (
    id: string,
    table: Partial<Table>
  ): Promise<Table> => {
    const { data } = await api.put(`/tables/${id}`, table);
    return data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/tables/${id}`);
  },
};
