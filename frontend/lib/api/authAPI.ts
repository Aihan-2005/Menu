import api from '../api';
import { User } from '@/types';

interface LoginResponse {
  accessToken: string;
  user: User;
}

export const authAPI = {
  login: async (
    username: string,
    password: string
  ): Promise<LoginResponse> => {
    const { data } = await api.post('/auth/login', {
      username,
      password,
    });
    return data;
  },

  register: async (
    username: string,
    email: string,
    password: string
  ): Promise<User> => {
    const { data } = await api.post('/auth/register', {
      username,
      email,
      password,
    });
    return data;
  },

  getMe: async (): Promise<User> => {
    const { data } = await api.get('/auth/me');
    return data;
  },
};
