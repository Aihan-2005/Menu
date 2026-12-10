export type Role = 'super_admin' | 'owner' | 'manager' | 'waiter';
export type RestaurantType = 'cafe' | 'restaurant' | 'fast-food';
export interface Restaurant {
    _id?: string;
    name: string;
    slug: string;
    type: RestaurantType;
    isActive?: boolean;
    chatAvailable?: boolean;
    theme: {
        template: 'cafe-minimal' | 'restaurant-classic';
        primaryColor: string;
        title?: string;
        subtitle?: string;
        backgroundColor?: string;
        accentColor?: string;
        showImages?: boolean;
    };
}
export interface Product {
    _id: string;
    name: string;
    description: string;
    category: 'drinks' | 'cakes' | 'tea' | 'food' | 'desserts';
    price: number;
    imageUrl?: string;
    hasUploadedImage?: boolean;
    isAvailable: boolean;
    createdAt?: string;
    updatedAt?: string;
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
    tableId: string | null;
    reservationId?: string;
    tableNumber: number | null;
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
    reservationId?: string | null;
    isActive: boolean;
    capacity: number;
    sessionExpiresAt?: string | null;
    createdAt: string;
    updatedAt: string;
}
export interface User {
    id: string;
    username: string;
    email: string;
    role: Role;
    restaurantId: string | null;
}
export interface CartItem {
    product: Product;
    quantity: number;
}

export type Theme = Restaurant['theme'];
export type ManagedRestaurant = Restaurant & { _id: string; isActive: boolean };
export interface StaffMember {
  _id: string;
  username: string;
  email: string;
  role: Exclude<Role, 'super_admin'>;
  isActive: boolean;
}
export interface CreateStaffInput {
  username: string;
  email: string;
  password: string;
  role: 'manager' | 'waiter';
}
export interface OrderDraftItem { productId: string; quantity: number; }

export interface Reservation {
  _id: string;
  tableId: string;
  guestName: string;
  partySize: number;
  startsAt: string;
  endsAt: string;
  status: 'booked' | 'seated' | 'completed' | 'cancelled';
}
