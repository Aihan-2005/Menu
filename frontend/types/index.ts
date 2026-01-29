export interface Product {
  _id: string;
  name: string;
  description: string;
  category: 'drinks' | 'cakes' | 'tea' | 'food' | 'desserts';
  price: number;
  imageUrl?: string;
  isAvailable: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface OrderItem {
  productId: string;
  productName: string;
  quantity: number;
  price: number;
  subtotal: number;
}

export type OrderStatus = 'pending' | 'preparing' | 'served' | 'closed';

export interface Order {
  _id: string;
  tableId: string;
  tableNumber: number;
  items: OrderItem[];
  totalAmount: number;
  status: OrderStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Table {
  _id: string;
  tableNumber: number;
  qrCode: string;
  isActive: boolean;
  capacity: number;
  createdAt: string;
  updatedAt: string;
}

export interface User {
  id: string;
  username: string;
  email: string;
  role: 'admin' | 'staff';
}

export interface CartItem {
  product: Product;
  quantity: number;
}

