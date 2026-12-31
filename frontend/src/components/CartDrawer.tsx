import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight, Truck } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { formatINR } from '../utils/format';

export const CartDrawer: React.FC = () => {
  const { cart, drawerOpen, setDrawerOpen, updateQty, removeItem } = useCart();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const freeShipThreshold = 499;
  const subtotal = cart?.subtotal || 0;
  const remaining = Math.max(0, freeShipThreshold - subtotal);
  const progress = Math.min(100, (subtotal / freeShipThreshold) * 100);

  return (
    <AnimatePresence>
      {drawerOpen && (
        <div className="fixed inset-0 z-[80] flex justify-end no-print" role="dialog" aria-modal="true" aria-label="Shopping cart">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-950/55 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            className="relative z-10 flex h-full w-full max-w-md flex-col bg-white dark:bg-slate-900 shadow-elevated"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-5 w-5 text-brand-600" />
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Your Cart ({cart?.totalItems || 0})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close cart"
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Free shipping meter */}
            {isAuthenticated && subtotal > 0 && (
              <div className="border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 px-5 py-3">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                  <Truck className="h-4 w-4 text-emerald-600 shrink-0" />
                  {remaining === 0 ? (
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                      Unlocked FREE Express Delivery!
                    </span>
                  ) : (
                    <span>
                      Add <strong className="tabular-nums">{formatINR(remaining)}</strong> more for FREE delivery
                    </span>
                  )}
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Items */}
            <div className="flex-1 overflow-y-auto px-5 py-4">
              {!isAuthenticated ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <ShoppingBag className="h-12 w-12 text-slate-300 dark:text-slate-600" />
                  <h3 className="mt-4 text-base font-bold">Sign in to view your cart</h3>
                  <p className="mt-1 text-sm text-slate-500">Your cart syncs securely with your ShopSphere account.</p>
                  <button
                    type="button"
                    onClick={() => { setDrawerOpen(false); navigate('/login'); }}
                    className="mt-5 rounded-xl bg-brand-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
                  >
                    Sign In
                  </button>
                </div>
              ) : !cart || cart.items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <ShoppingBag className="h-12 w-12 text-slate-300 dark:text-slate-600" />
                  <h3 className="mt-4 text-base font-bold">Your cart is empty</h3>
                  <p className="mt-1 text-sm text-slate-500">Discover 180+ curated products with fast delivery.</p>
                  <button
                    type="button"
                    onClick={() => { setDrawerOpen(false); navigate('/products'); }}
                    className="mt-5 rounded-xl bg-brand-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
                  >
                    Start Shopping
                  </button>
                </div>
              ) : (
                <ul className="space-y-4">
                  {cart.items.map((item) => (
                    <li
                      key={item.id}
                      className="flex gap-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3 bg-white dark:bg-slate-900"
                    >
                      <Link
                        to={`/product/${item.productSlug}`}
                        onClick={() => setDrawerOpen(false)}
                        className="h-20 w-20 shrink-0 rounded-xl bg-slate-50 dark:bg-slate-800 p-1.5"
                      >
                        <img src={item.primaryImage} alt={item.productName} className="h-full w-full object-contain" />
                      </Link>
                      <div className="min-w-0 flex-1">
                        <Link
                          to={`/product/${item.productSlug}`}
                          onClick={() => setDrawerOpen(false)}
                          className="line-clamp-2 text-xs font-semibold text-slate-900 dark:text-slate-100 hover:text-brand-600"
                        >
                          {item.productName}
                        </Link>
                        <p className="mt-0.5 text-[11px] text-slate-500">{item.brand}</p>
                        <div className="mt-1.5 flex items-baseline gap-1.5">
                          <span className="text-sm font-extrabold text-slate-900 dark:text-white tabular-nums">
                            {formatINR(item.unitPrice)}
                          </span>
                          {item.mrp > item.unitPrice && (
                            <span className="text-[11px] text-slate-400 line-through tabular-nums">
                              {formatINR(item.mrp)}
                            </span>
                          )}
                        </div>
                        <div className="mt-2.5 flex items-center justify-between">
                          <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700">
                            <button
                              type="button"
                              aria-label="Decrease quantity"
                              disabled={item.quantity <= 1}
                              onClick={() => updateQty(item.id, item.quantity - 1)}
                              className="p-1.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 disabled:opacity-40"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="w-8 text-center text-xs font-bold tabular-nums">{item.quantity}</span>
                            <button
                              type="button"
                              aria-label="Increase quantity"
                              disabled={item.quantity >= item.availableStock}
                              onClick={() => updateQty(item.id, item.quantity + 1)}
                              className="p-1.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 disabled:opacity-40"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                          <button
                            type="button"
                            aria-label="Remove item"
                            onClick={() => removeItem(item.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-500 transition"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Footer Totals */}
            {cart && cart.items.length > 0 && (
              <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900 px-5 py-4 space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600 dark:text-slate-400">Subtotal ({cart.totalItems} items)</span>
                  <span className="font-bold text-slate-900 dark:text-white tabular-nums">{formatINR(cart.subtotal)}</span>
                </div>
                {cart.totalSavings > 0 && (
                  <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    You save {formatINR(cart.totalSavings)} on this order!
                  </p>
                )}
                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    to="/cart"
                    onClick={() => setDrawerOpen(false)}
                    className="flex items-center justify-center rounded-xl border border-slate-300 dark:border-slate-700 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                  >
                    View Cart
                  </Link>
                  <button
                    type="button"
                    onClick={() => { setDrawerOpen(false); navigate('/checkout'); }}
                    className="flex items-center justify-center gap-1.5 rounded-xl bg-saffron-500 hover:bg-saffron-600 py-2.5 text-sm font-bold text-white shadow-sm transition"
                  >
                    Checkout <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
