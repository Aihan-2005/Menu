import api from '../api';
import type { Order, Reservation } from '@/types';

export const reservationsAPI = {
  list: async (history: boolean) => (await api.get<Reservation[]>('/reservations', { params: { history } })).data,
  create: async (input: { tableId: string; guestName: string; partySize: number; startsAt: string; durationMinutes: number }) =>
    (await api.post<Reservation>('/reservations', input)).data,
  checkIn: async (id: string) =>
    (await api.post<{ reservation: Reservation; qrCode: string; token: string; expiresAt: string }>(`/reservations/${id}/check-in`)).data,
  cancel: async (id: string) => (await api.post<Reservation>(`/reservations/${id}/cancel`)).data,
  orders: async (reservationId: string) => (await api.get<Order[]>('/orders', { params: { reservationId } })).data,
};
