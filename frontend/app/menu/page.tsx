'use client';

import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { productsAPI, ordersAPI, tablesAPI } from '@/lib/api';
import { Product, Table, CartItem, Order } from '@/types';
import MenuCategory from '@/components/MenuCategory';
import Cart from '@/components/Cart';
import OrderStatus from '@/components/OrderStatus';

const categories = [
  { id: 'drinks', name: 'Hot & Cold Drinks', icon: '☕' },
  { id: 'tea', name: 'Tea Services', icon: '🫖' },
  { id: 'cakes', name: 'Cakes & Desserts', icon: '🍰' },
  { id: 'food', name: 'Full Meals', icon: '🍽️' },
];

export default function MenuPage() {
  const searchParams = useSearchParams();
  const tableParam = searchParams.get('table');

  const [table, setTable] = useState<Table | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCart, setShowCart] = useState(false);
  const [orderSubmitted, setOrderSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    let active = true;

    try {
      setLoading(true);
      setError(null);

      if (tableParam) {
        try {
          const tableData = await tablesAPI.getById(tableParam);
          if (active) setTable(tableData);
        } catch {
          if (active) {
            setTable({
              _id: tableParam,
              tableNumber: Number(tableParam) || 1,
              qrCode: tableParam,
              isActive: true,
              capacity: 4,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            });
          }
        }
      }

      const productsData = await productsAPI.getAll();
      if (active) setProducts(productsData);

      if (tableParam) {
        try {
          const ordersData = await ordersAPI.getByTable(tableParam);
          if (active) setOrders(ordersData);
        } catch {
          // ignore
        }
      }
    } catch (err: any) {
      if (active) setError(err?.message || 'Failed to load menu');
    } finally {
      if (active) setLoading(false);
    }

    return () => {
      active = false;
    };
  }, [tableParam]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  /* ---------------- Cart Logic ---------------- */

  const addToCart = (product: Product) => {
    if (!product.isAvailable) return;

    setCart((prev) => {
      const item = prev.find((i) => i.product._id === product._id);
      if (item) {
        return prev.map((i) =>
          i.product._id === product._id
            ? { ...i, quantity: i.quantity + 1 }
            : i
        );
      }
      return [...prev, { product, quantity: 1 }];
    });

    setShowCart(true);
  };

  const updateQuantity = (productId: string, quantity: number) => {
    setCart((prev) =>
      quantity <= 0
        ? prev.filter((i) => i.product._id !== productId)
        : prev.map((i) =>
            i.product._id === productId ? { ...i, quantity } : i
          )
    );
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((i) => i.product._id !== productId));
  };

  const submitOrder = async () => {
    if (!table || cart.length === 0 || submitting) return;

    try {
      setSubmitting(true);

      const order = await ordersAPI.create({
        tableId: table._id,
        items: cart.map((i) => ({
          productId: i.product._id,
          quantity: i.quantity,
        })),
      });

      setOrders((prev) => [order, ...prev]);
      setCart([]);
      setShowCart(false);
      setOrderSubmitted(true);

      setTimeout(() => setOrderSubmitted(false), 4000);
    } catch (err: any) {
      setError(err?.message || 'Failed to submit order');
    } finally {
      setSubmitting(false);
    }
  };

  const totalAmount = cart.reduce(
    (sum, i) => sum + i.product.price * i.quantity,
    0
  );

  const formatPrice = (price: number) =>
    price.toLocaleString('fa-IR') + ' تومان';

  /* ---------------- UI ---------------- */

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin h-12 w-12 border-b-2 border-cafe-brown rounded-full mx-auto mb-4" />
          <p className="text-gray-600">در حال بارگذاری منو...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-50">
      <header className="bg-white sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between">
          <div>
            <h1 className="text-2xl font-bold text-cafe-brown">☕ Café Menu</h1>
            {table && (
              <p className="text-sm text-gray-600">
                Table {table.tableNumber}
              </p>
            )}
          </div>

          <button
            onClick={() => setShowCart(true)}
            className="relative bg-cafe-brown text-white px-4 py-2 rounded-lg"
          >
            🛒 Cart
            {cart.length > 0 && (
              <span className="absolute -top-2 -right-2 bg-red-500 text-xs rounded-full w-5 h-5 flex items-center justify-center">
                {cart.reduce((s, i) => s + i.quantity, 0)}
              </span>
            )}
          </button>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-6 space-y-8">
        {orders.length > 0 && (
          <section>
            <h2 className="text-xl font-semibold mb-3">سفارش‌های شما</h2>
            {orders.map((o) => (
              <OrderStatus key={o._id} order={o} />
            ))}
          </section>
        )}

        {orderSubmitted && (
          <div className="bg-green-100 border border-green-400 text-green-700 p-4 rounded-lg">
            سفارش شما با موفقیت ثبت شد ✅
          </div>
        )}

        {categories.map((cat) => {
          const list = products.filter(
            (p) => p.category === cat.id && p.isAvailable
          );
          if (!list.length) return null;

          return (
            <MenuCategory
              key={cat.id}
              category={cat}
              products={list}
              onAddToCart={addToCart}
            />
          );
        })}
      </div>

      {showCart && (
        <Cart
          cart={cart}
          onClose={() => setShowCart(false)}
          onUpdateQuantity={updateQuantity}
          onRemove={removeFromCart}
          onSubmit={submitOrder}
          totalAmount={formatPrice(totalAmount)}
          disabled={!table || cart.length === 0 || submitting}
        />
      )}
    </div>
  );
}
