import api from '../api';
import type { CreateStaffInput, ManagedRestaurant, StaffMember, Theme } from '@/types';
export const restaurantsAPI = {
  me: async () => (await api.get<ManagedRestaurant>('/restaurants/me')).data,
  staff: async () => (await api.get<StaffMember[]>('/restaurants/staff')).data,
  createStaff: async (input: CreateStaffInput) => (await api.post('/restaurants/staff', input)).data,
  updateTheme: async (theme: Theme) => (await api.patch<ManagedRestaurant>('/restaurants/theme', theme)).data,
};
