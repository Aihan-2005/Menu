'use client';

import { useEffect, useMemo } from 'react';
import { Order, OrderStatus } from '@/types';

interface OrderModalProps {
  order: Order;
  onClose: () => void;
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

export default function OrderModal({
  order,
  onClose,
  onStatusUpdate,
  onDelete,
}: OrderModalProps) {
  const status = statusConfig[order.status];
  const orderDate = new Date(order.createdAt);

  const nextStatus = useMemo(
    () => statusFlow[order.status],
    [order.status]
  );

  /* Close on ESC */
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
      />

      {/* Modal Wrapper */}
      <div className="absolute inset-0 flex items-center justify-center p-4">
        <div
          onClick={(e) => e.stopPropagation()}
          className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
        >
          {/* Header */}
          <div className="sticky top-0 bg-white border-b px-6 py-4 flex justify-between">
            <div>
              <h2 className="text-2xl font-bold text-cafe-brown">Order Details</h2>
              <p className="text-sm text-gray-500">Table {order.tableNumber}</p>
            </div>
            <button
              onClick={onClose}
              aria-label="Close"
              className="text-gray-500 hover:text-gray-700 text-3xl leading-none"
            >
              ×
            </button>
          </div>

          {/* Content */}
          <div className="p-6 space-y-6">
            {/* Meta */}
            <div className="flex justify-between">
              <div>
                <p className="text-sm text-gray-500">Order ID</p>
                <p className="font-mono text-sm">{order._id}</p>
              </div>
              <span className={`px-3 py-1 rounded-full text-sm font-semibold ${status.color} ${status.bgColor}`}>
                {status.label}
              </span>
            </div>

            <div>
              <p className="text-sm text-gray-500">Order Time</p>
              <p className="font-semibold">
                {orderDate.toLocaleString([], {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            </div>

            {/* Items */}
            <div>
              <h3 className="text-lg font-semibold mb-4">Items</h3>
              <div className="space-y-3">
                {order.items.map((item, i) => (
                  <div
                    key={i}
                    className="flex justify-between p-4 bg-gray-50 rounded-lg"
                  >
                    <div>
                      <p className="font-semibold">{item.productName}</p>
                      <p className="text-sm text-gray-500">
                        Quantity: {item.quantity}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-500">
                        ${item.price.toFixed(2)} each
                      </p>
                      <p className="font-bold text-cafe-brown">
                        ${item.subtotal.toFixed(2)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {order.notes && (
              <div>
                <h3 className="text-lg font-semibold mb-2">Notes</h3>
                <p className="bg-gray-50 p-4 rounded-lg text-gray-600">
                  {order.notes}
                </p>
              </div>
            )}

            {/* Total */}
            <div className="flex justify-between border-t pt-4">
              <span className="text-xl font-semibold">Total</span>
              <span className="text-3xl font-bold text-cafe-brown">
                ${order.totalAmount.toFixed(2)}
              </span>
            </div>
          </div>

          {/* Footer */}
          <div className="sticky bottom-0 bg-gray-50 border-t px-6 py-4 flex justify-between">
            <button
              onClick={() => onDelete(order._id)}
              className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600"
            >
              Close Order
            </button>

            {nextStatus && (
              <button
                onClick={() => {
                  onStatusUpdate(order._id, nextStatus);
                  onClose();
                }}
                className="px-6 py-2 bg-cafe-brown text-white rounded-lg font-semibold"
              >
                Mark as {statusConfig[nextStatus].label}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
