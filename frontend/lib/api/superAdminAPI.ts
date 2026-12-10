import { platformClient as api } from '../api';
import type { ManagedRestaurant, RestaurantType, User } from '@/types';
export interface CreateRestaurantInput { name: string; slug: string; type: RestaurantType; owner: { username: string; email: string; password: string }; }
export interface AIAccount { balance: number; menuEnabled: boolean; analyticsEnabled: boolean }
export interface AIWallet {
  account: AIAccount;
  costs: { menu: number; analytics: number };
  provider: { source: 'restaurant' | 'platform' | 'none'; configured: boolean; canSetKey: boolean; keyUpdatedAt: string | null };
  entries: { _id: string; kind: 'topup' | 'menu' | 'analytics' | 'refund'; delta: number; createdAt: string }[];
}
const walletPath = (id: string) => `/super-admin/restaurants/${id}/ai`;

export const superAdminAPI = {
  wallet: async (id: string) => (await api.get<AIWallet>(walletPath(id))).data,
  setAI: async (id: string, settings: Partial<Pick<AIAccount, 'menuEnabled' | 'analyticsEnabled'>>) => (await api.patch<AIAccount>(walletPath(id), settings)).data,
  topUp: async (id: string, amount: number, requestKey: string) =>
    (await api.post<AIAccount>(`${walletPath(id)}/topups`, { amount, requestKey })).data,
  browse: async (params: { page: number; query: string; status: 'all' | 'active' | 'inactive' }) =>
    (await api.get<{ items: ManagedRestaurant[]; total: number; page: number; pageSize: number }>('/super-admin/directory', { params })).data,
  getRestaurant: async (id: string) =>
    (await api.get<{ restaurant: ManagedRestaurant; products: number; available: number }>(`/super-admin/restaurants/${id}`)).data,
  setProviderKey: async (id: string, apiKey: string) => { await api.put(`${walletPath(id)}/key`, { apiKey }); },
  removeProviderKey: async (id: string) => { await api.delete(`${walletPath(id)}/key`); },
  list: async () => (await api.get<ManagedRestaurant[]>('/super-admin/restaurants')).data,
  create: async (input: CreateRestaurantInput) => (await api.post<{ restaurant: ManagedRestaurant; owner: Pick<User, 'id' | 'username' | 'email' | 'role'> }>('/super-admin/restaurants', input)).data,
  setActive: async (id: string, isActive: boolean) => (await api.patch<ManagedRestaurant>(`/super-admin/restaurants/${id}/status`, { isActive })).data,
};
