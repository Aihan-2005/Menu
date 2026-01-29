'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ordersAPI, authAPI } from '@/lib/api';
import { Order, OrderStatus } from '@/types';
import OrderCard from '@/components/admin/OrderCard';
import OrderModal from '@/components/admin/OrderModal';

export default function AdminDashboard() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [filterStatus, setFilterStatus] = useState<OrderStatus | 'all'>('all');
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    checkAuth();
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      loadOrders();
      const interval = setInterval(loadOrders, 5000); // Refresh every 5 seconds
      return () => clearInterval(interval);
    }
  }, [isAuthenticated, filterStatus]);

  const checkAuth = async () => {
    try {
      await authAPI.getMe();
      setIsAuthenticated(true);
    } catch {
      router.push('/admin/login');
    }
  };

  const loadOrders = async () => {
    try {
      const status = filterStatus === 'all' ? undefined : filterStatus;
      const data = await ordersAPI.getAll(status);
      setOrders(data);
      setError('');
    } catch (err: any) {
      if (err.response?.status === 401) {
        router.push('/admin/login');
      } else {
        setError(err.message || 'Failed to load orders');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (orderId: string, newStatus: OrderStatus) => {
    try {
      await ordersAPI.updateStatus(orderId, newStatus);
      await loadOrders();
      if (selectedOrder?._id === orderId) {
        setSelectedOrder({ ...selectedOrder, status: newStatus });
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to update order status');
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    if (!confirm('Are you sure you want to close this order?')) return;

    try {
      await ordersAPI.delete(orderId);
      await loadOrders();
      if (selectedOrder?._id === orderId) {
        setSelectedOrder(null);
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to delete order');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('auth_token');
    router.push('/admin/login');
  };

  // Group orders by table
  const ordersByTable = orders.reduce((acc, order) => {
    const tableNum = order.tableNumber;
    if (!acc[tableNum]) {
      acc[tableNum] = [];
    }
    acc[tableNum].push(order);
    return acc;
  }, {} as Record<number, Order[]>);

  if (loading && !isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cafe-brown mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-50">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-cafe-brown">☕ Admin Dashboard</h1>
            <p className="text-sm text-gray-600">Live Order Management</p>
          </div>
          <div className="flex items-center gap-4">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as OrderStatus | 'all')}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cafe-brown outline-none"
            >
              <option value="all">All Orders</option>
              <option value="pending">Pending</option>
              <option value="preparing">Preparing</option>
              <option value="served">Served</option>
            </select>
            <button
              onClick={handleLogout}
              className="bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-red-600 transition-colors"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-6">
        {error && (
          <div className="mb-6 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        {orders.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl shadow-md">
            <p className="text-gray-500 text-lg">No active orders</p>
            <p className="text-gray-400 text-sm mt-2">Orders will appear here when customers place them</p>
          </div>
        ) : (
          <div className="space-y-6">
            {Object.entries(ordersByTable)
              .sort(([a], [b]) => Number(a) - Number(b))
              .map(([tableNum, tableOrders]) => (
                <div key={tableNum} className="bg-white rounded-xl shadow-md p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-2xl font-bold text-cafe-brown">
                      Table {tableNum}
                    </h2>
                    <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-semibold">
                      {tableOrders.length} {tableOrders.length === 1 ? 'order' : 'orders'}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {tableOrders.map((order) => (
                      <OrderCard
                        key={order._id}
                        order={order}
                        onView={() => setSelectedOrder(order)}
                        onStatusUpdate={handleStatusUpdate}
                        onDelete={handleDeleteOrder}
                      />
                    ))}
                  </div>
                </div>
              ))}
          </div>
        )}
      </div>

      {selectedOrder && (
        <OrderModal
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          onStatusUpdate={handleStatusUpdate}
          onDelete={handleDeleteOrder}
        />
      )}
    </div>
  );
}

