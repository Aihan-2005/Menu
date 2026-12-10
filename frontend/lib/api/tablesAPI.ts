import api from '../api';
import type { Table } from '@/types';
export const tablesAPI = {
    getAll: async () => (await api.get<Table[]>('/tables')).data,
    create: async (table: Pick<Table, 'tableNumber' | 'capacity'>) => (await api.post<Table>('/tables', table)).data,
    update: async (id: string, table: Partial<Pick<Table, 'tableNumber' | 'capacity' | 'isActive'>>) => (await api.put<Table>(`/tables/${id}`, table)).data,
    openSession: async (id: string) => (await api.post<{
        token: string;
        qrCode: string;
        expiresAt: string;
    }>(`/tables/${id}/session`)).data,
    closeSession: async (id: string, expected: { reservationId?: string; expiresAt?: string }) => {
      await api.delete(`/tables/${id}/session`, { params: expected });
    },
};
