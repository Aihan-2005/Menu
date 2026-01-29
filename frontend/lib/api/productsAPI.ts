import api from '../api';
import { Product } from '@/types';

export const productsAPI = {
  getAll: async (category?: Product['category']): Promise<Product[]> => {
    const { data } = await api.get('/products', {
      params: category ? { category } : undefined,
    });
    return data;
  },

  getById: async (id: string): Promise<Product> => {
    const { data } = await api.get(`/products/${id}`);
    return data;
  },

  create: async (
    product: Omit<Product, '_id' | 'createdAt' | 'updatedAt'>
  ): Promise<Product> => {
    const { data } = await api.post('/products', product);
    return data;
  },

  update: async (
    id: string,
    product: Partial<Product>
  ): Promise<Product> => {
    const { data } = await api.put(`/products/${id}`, product);
    return data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/products/${id}`);
  },
};
