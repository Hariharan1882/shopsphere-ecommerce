import React from 'react';
import { Heart } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { ProductCard } from '../components/ProductCard';
import { EmptyState } from '../components/EmptyState';

export const WishlistPage: React.FC = () => {
  const { wishlist } = useCart();

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-6">
      <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mb-6">
        My Wishlist <span className="text-slate-400 font-semibold text-xl">({wishlist.length})</span>
      </h1>
      {wishlist.length === 0 ? (
        <EmptyState
          icon={<Heart className="h-7 w-7" />}
          title="No saved items yet"
          description="Tap the heart icon on any product to save favorites here for later comparison or purchase."
          actionLabel="Discover Products"
          actionTo="/products"
        />
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
          {wishlist.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
};
