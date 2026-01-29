'use client';

import { memo } from 'react';
import Image from 'next/image';
import { Product } from '@/types';

interface MenuCategoryProps {
  category: { id: string; name: string; icon: string };
  products: Product[];
  onAddToCart: (product: Product) => void;
}

function MenuCategory({
  category,
  products,
  onAddToCart,
}: MenuCategoryProps) {
  return (
    <section className="bg-white rounded-xl shadow-md p-6">
      <h2 className="text-2xl font-bold text-cafe-brown mb-6 flex items-center gap-2">
        <span className="text-3xl">{category.icon}</span>
        {category.name}
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {products.map((product) => (
          <div
            key={product._id}
            className="border border-gray-200 rounded-lg p-4 hover:shadow-lg transition-shadow"
          >
            {product.imageUrl && (
              <div className="w-full h-48 bg-gray-100 rounded-lg mb-3 overflow-hidden relative">
                <Image
                  src={product.imageUrl}
                  alt={product.name}
                  fill
                  unoptimized
                  className="object-cover"
                />
              </div>
            )}

            <h3 className="font-semibold text-lg mb-1">
              {product.name}
            </h3>

            <p className="text-gray-600 text-sm mb-3 line-clamp-2">
              {product.description}
            </p>

            <div className="flex items-center justify-between">
              <span className="text-xl font-bold text-cafe-brown">
                ${product.price.toFixed(2)}
              </span>

              <button
                type="button"
                aria-label={`Add ${product.name} to cart`}
                onClick={() => onAddToCart(product)}
                className="bg-cafe-brown text-white px-4 py-2 rounded-lg hover:bg-opacity-90 transition-colors text-sm font-medium"
              >
                Add to Cart
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default memo(MenuCategory);
