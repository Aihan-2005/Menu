'use client';

import { memo } from 'react';
import { Order, OrderStatus } from '@/types';

interface OrderStatusProps {
  order: Order;
}

const statusConfig: Record<
  OrderStatus,
  { label: string; color: string; bgColor: string }
> = {
  pending: {
    label: 'Pending',
    color: 'text-yellow-700',
    bgColor: 'bg-yellow-100',
  },
  preparing: {
    label: 'Preparing',
    color: 'text-blue-700',
    bgColor: 'bg-blue-100',
  },
  served: {
    label: 'Served',
    color: 'text-green-700',
    bgColor: 'bg-green-100',
  },
  closed: {
    label: 'Closed',
    color: 'text-gray-700',
    bgColor: 'bg-gray-100',
  },
};

function OrderStatusComponent({ order }: OrderStatusProps) {
  const status = statusConfig[order.status];
  const orderDate = new Date(order.createdAt);

  return (
    <div className="bg-white rounded-lg shadow-md p-4 border-l-4 border-cafe-brown">
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="font-semibold text-lg">
            Order #{order._id.slice(-6)}
          </h3>
          <p className="text-sm text-gray-500">
            {orderDate.toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </p>
        </div>

        <span
          role="status"
          aria-live="polite"
          className={`px-3 py-1 rounded-full text-sm font-semibold ${status.color} ${status.bgColor}`}
        >
          {status.label}
        </span>
      </div>

      <div className="space-y-2 mb-3">
        {order.items.map((item, index) => (
          <div
            key={`${item.productName}-${index}`}
            className="flex items-center justify-between text-sm"
          >
            <span className="text-gray-700">
              {item.quantity}× {item.productName}
            </span>
            <span className="font-semibold text-cafe-brown">
              ${item.subtotal.toFixed(2)}
            </span>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between pt-3 border-t border-gray-200">
        <span className="font-semibold">Total</span>
        <span className="text-xl font-bold text-cafe-brown">
          ${order.totalAmount.toFixed(2)}
        </span>
      </div>
    </div>
  );
}

export default memo(OrderStatusComponent);
