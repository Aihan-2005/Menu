'use client';

import { memo, useMemo } from 'react';
import { Order, OrderStatus } from '@/types';

interface OrderCardProps {
  order: Order;
  onView: () => void;
  onStatusUpdate: (orderId: string, status: OrderStatus) => void;
  onDelete: (orderId: string) => void;
}

const statusConfig: Record<
  OrderStatus,
  { label: string; color: string; bgColor: string }
> = {
  pending: { label: 'Pending', color: 'text-yellow-700', bgColor: 'bg-yellow-100' },
  preparing: { label: 'Preparing', color: 'text-blue-700', bgColor: 'bg-blue-100' },
  served: { label: 'Served', color: 'text-green-700', bgColor: 'bg-green-100' },
  closed: { label: 'Closed', color: 'text-gray-700', bgColor: 'bg-gray-100' },
};

const statusFlow: Record<OrderStatus, OrderStatus | null> = {
  pending: 'preparing',
  preparing: 'served',
  served: 'closed',
  closed: null,
};

function OrderCard({ order, onView, onStatusUpdate }: OrderCardProps) {
  const status = statusConfig[order.status];

  const { itemCount, orderTime, nextStatus } = useMemo(() => {
    return {
      itemCount: order.items.reduce((s, i) => s + i.quantity, 0),
      orderTime: new Date(order.createdAt).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
      nextStatus: statusFlow[order.status],
    };
  }, [order]);

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onView}
      onKeyDown={(e) => e.key === 'Enter' && onView()}
      className="border border-gray-200 rounded-lg p-4 hover:shadow-lg transition-shadow cursor-pointer focus:outline-none focus:ring-2 focus:ring-cafe-brown"
    >
      <div className="flex items-start justify-between mb-3">
        <div>
          <p className="text-sm text-gray-500">Order #{order._id.slice(-6)}</p>
          <p className="text-xs text-gray-400">{orderTime}</p>
        </div>

        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${status.color} ${status.bgColor}`}>
          {status.label}
        </span>
      </div>

      <div className="mb-3">
        <p className="text-sm text-gray-600 mb-1">
          {itemCount} {itemCount === 1 ? 'item' : 'items'}
        </p>

        <div className="text-xs text-gray-500 space-y-1">
          {order.items.slice(0, 2).map((item, idx) => (
            <p key={idx}>
              {item.quantity}× {item.productName}
            </p>
          ))}
          {order.items.length > 2 && (
            <p className="text-gray-400">+{order.items.length - 2} more…</p>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between pt-3 border-t border-gray-200">
        <span className="text-lg font-bold text-cafe-brown">
          ${order.totalAmount.toFixed(2)}
        </span>

        {nextStatus && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onStatusUpdate(order._id, nextStatus);
            }}
            className="px-3 py-1 bg-cafe-brown text-white text-xs rounded-lg hover:bg-opacity-90"
          >
            Mark as {statusConfig[nextStatus].label}
          </button>
        )}
      </div>
    </div>
  );
}

export default memo(OrderCard);
