import api from '../api';
import type { ManagedRestaurant, RestaurantType, User } from '@/types';
export interface CreateRestaurantInput { name: string; slug: string; type: RestaurantType; owner: { username: string; email: string; password: string }; }
export const superAdminAPI = {
  list: async () => (await api.get<ManagedRestaurant[]>('/super-admin/restaurants')).data,
  create: async (input: CreateRestaurantInput) => (await api.post<{ restaurant: ManagedRestaurant; owner: Pick<User, 'id' | 'username' | 'email' | 'role'> }>('/super-admin/restaurants', input)).data,
  setActive: async (id: string, isActive: boolean) => (await api.patch<ManagedRestaurant>(`/super-admin/restaurants/${id}/status`, { isActive })).data,
};
