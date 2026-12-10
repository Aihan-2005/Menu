import api from '../api';
import type { OrderStatus } from '@/types';

export type AnalyticsMessage = { role: 'user' | 'assistant'; text: string };

export type ReportDays = 7 | 30;
export interface AnalyticsReport {
  days: ReportDays;
  timezone: string;
  asOf: string;
  orderCount: number;
  totalAmount: number;
  averageAmount: number;
  statuses: Record<OrderStatus, number>;
  daily: { date: string; count: number; total: number }[];
  products: { id: string; name: string; quantity: number; total: number }[];
  aiAvailable: boolean;
  aiBalance: number;
  aiCost: number;
  units: number;
  closedAmount: number;
  peakHour: { hour: number; count: number } | null;
  previous: { count: number; total: number };
  channels: Record<'table' | 'counter', { count: number; total: number }>;
}

export const analyticsAPI = {
  report: async (days: ReportDays) =>
    (await api.get<AnalyticsReport>('/analytics', { params: { days } })).data,
  insight: async (days: ReportDays, question?: string, history: AnalyticsMessage[] = []) =>
    (await api.post<{ insight: string; asOf: string; aiBalance: number }>('/analytics/insight', { question, history }, { params: { days } })).data,
};
