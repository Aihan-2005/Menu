import api from '../api';
import type { Product } from '@/types';
export const productsAPI = {
    getAll: async () => (await api.get<Product[]>('/products')).data,
    getById: async (id: string) => (await api.get<Product>(`/products/${id}`)).data,
    create: async (product: Pick<Product, 'name' | 'description' | 'category' | 'price'> & Partial<Pick<Product, 'imageUrl' | 'isAvailable'>>) => (await api.post<Product>('/products', product)).data,
    update: async (id: string, product: Partial<Pick<Product, 'name' | 'description' | 'category' | 'price' | 'imageUrl' | 'isAvailable'>>) => (await api.put<Product>(`/products/${id}`, product)).data,
    delete: async (id: string) => { await api.delete(`/products/${id}`); },
};
