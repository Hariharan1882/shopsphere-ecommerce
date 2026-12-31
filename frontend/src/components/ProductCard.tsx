import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, ShoppingCart, ShieldCheck } from 'lucide-react';
import type { Product } from '../types';
import { formatINR } from '../utils/format';
import { RatingPill } from './StarRating';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

interface ProductCardProps {
  product: Product;
  compact?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, compact = false }) => {
  const { addToCart, toggleWishlist, isWishlisted } = useCart();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const wishlisted = isWishlisted(product.id);
  const outOfStock = product.availableStock <= 0;

  const badgeStyle =
    product.badge === 'FLASH DEAL'
      ? 'bg-saffron-500 text-white'
      : product.badge === 'LIMITED STOCK'
      ? 'bg-rose-600 text-white'
      : product.badge === 'BESTSELLER'
      ? 'bg-navy-800 text-white dark:bg-brand-600'
      : 'bg-emerald-600 text-white';

  const handleAdd = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      navigate(`/login?redirect=/product/${product.slug}`);
      return;
    }
    await addToCart(product.id, 1, true);
  };

  const handleWish = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    await toggleWishlist(product.id);
  };

  return (
    <Link
      to={`/product/${product.slug}`}
      className="group relative flex flex-col overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card hover:border-brand-200 dark:hover:border-brand-700/60"
    >
      {/* Image area */}
      <div className={`relative overflow-hidden bg-slate-50 dark:bg-slate-800/60 ${compact ? 'aspect-square p-3' : 'aspect-[4/3] p-4'}`}>
        {product.badge && (
          <span className={`absolute left-2.5 top-2.5 z-10 rounded-md px-2 py-0.5 text-[10px] font-bold tracking-wide uppercase shadow-sm ${badgeStyle}`}>
            {product.badge}
          </span>
        )}
        <button
          type="button"
          onClick={handleWish}
          aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
          className="absolute right-2.5 top-2.5 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 dark:bg-slate-900/90 shadow-sm ring-1 ring-slate-200/80 dark:ring-slate-700 text-slate-500 hover:text-rose-500 transition"
        >
          <Heart className={`h-4 w-4 ${wishlisted ? 'fill-rose-500 text-rose-500' : ''}`} />
        </button>

        <img
          src={product.primaryImage || '/images/banners/electronics.jpg'}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).src = '/images/banners/electronics.jpg';
          }}
        />
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 truncate">
            {product.brand}
          </span>
          <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-brand-600 dark:text-blue-400 shrink-0">
            <ShieldCheck className="h-3 w-3" /> Assured
          </span>
        </div>

        <h3 className="mt-1 line-clamp-2 text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug group-hover:text-brand-600 dark:group-hover:text-blue-400 transition-colors min-h-[2.5rem]">
          {product.name}
        </h3>

        <div className="mt-2">
          <RatingPill rating={product.ratingAvg} count={product.reviewCount} />
        </div>

        <div className="mt-auto pt-3">
          <div className="flex flex-wrap items-baseline gap-1.5">
            <span className="text-lg font-extrabold text-slate-900 dark:text-white tabular-nums">
              {formatINR(product.price)}
            </span>
            {product.mrp > product.price && (
              <>
                <span className="text-xs text-slate-400 line-through tabular-nums">
                  {formatINR(product.mrp)}
                </span>
                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {product.discountPercent}% off
                </span>
              </>
            )}
          </div>

          <div className="mt-1 flex items-center justify-between text-[11px]">
            {outOfStock ? (
              <span className="font-semibold text-rose-600">Out of stock</span>
            ) : product.availableStock <= 12 ? (
              <span className="font-semibold text-amber-600 dark:text-amber-400">
                Only {product.availableStock} left
              </span>
            ) : (
              <span className="text-slate-500 dark:text-slate-400">Free Delivery</span>
            )}
          </div>

          {!compact && (
            <button
              type="button"
              onClick={handleAdd}
              disabled={outOfStock}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-navy-800 hover:bg-brand-600 dark:bg-brand-600 dark:hover:bg-brand-500 px-3 py-2 text-xs font-semibold text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ShoppingCart className="h-3.5 w-3.5" />
              {outOfStock ? 'Unavailable' : 'Add to Cart'}
            </button>
          )}
        </div>
      </div>
    </Link>
  );
};
