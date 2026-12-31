import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, Trash2, Heart, Tag, ShieldCheck, ArrowRight, ShoppingBag } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { cartApi, catalogApi } from '../services/api';
import type { ApplyCouponResponse, Coupon } from '../types';
import { formatINR, getErrorMessage } from '../utils/format';
import { EmptyState } from '../components/EmptyState';
import { useToast } from '../context/ToastContext';

export const CartPage: React.FC = () => {
  const { cart, updateQty, removeItem, toggleWishlist } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [couponInput, setCouponInput] = useState('');
  const [applied, setApplied] = useState<ApplyCouponResponse | null>(null);
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    catalogApi.coupons().then(setCoupons).catch(() => {});
  }, []);

  const applyCode = async (code: string) => {
    if (!code.trim()) return;
    setApplying(true);
    try {
      const res = await cartApi.applyCoupon(code.trim());
      setApplied(res);
      setCouponInput(res.code);
      sessionStorage.setItem('ss_coupon', res.code);
      showToast(`Coupon ${res.code} applied — Saved ${formatINR(res.discountAmount)}!`, 'success');
    } catch (err) {
      setApplied(null);
      sessionStorage.removeItem('ss_coupon');
      showToast(getErrorMessage(err), 'error');
    } finally {
      setApplying(false);
    }
  };

  if (!cart || cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-12">
        <EmptyState
          icon={<ShoppingBag className="h-7 w-7" />}
          title="Your shopping cart is empty"
          description="Looks like you haven't added anything yet. Explore 180+ products across electronics, fashion, home & more."
          actionLabel="Explore Products"
          actionTo="/products"
        />
      </div>
    );
  }

  const discountAmt = applied?.discountAmount || 0;
  const finalTotal = Math.max(0, cart.subtotal - discountAmt) + cart.shippingFee + cart.estimatedTax;

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-6">
      <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mb-6">
        Shopping Cart <span className="text-slate-400 font-semibold text-xl">({cart.totalItems} items)</span>
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Items List */}
        <div className="lg:col-span-8 space-y-4">
          {cart.items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col sm:flex-row gap-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-soft"
            >
              <Link
                to={`/product/${item.productSlug}`}
                className="h-28 w-28 shrink-0 rounded-xl bg-slate-50 dark:bg-slate-800 p-2 mx-auto sm:mx-0"
              >
                <img src={item.primaryImage} alt={item.productName} className="h-full w-full object-contain" />
              </Link>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{item.brand}</p>
                    <Link
                      to={`/product/${item.productSlug}`}
                      className="text-base font-bold text-slate-900 dark:text-white hover:text-brand-600 line-clamp-2"
                    >
                      {item.productName}
                    </Link>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-lg font-extrabold text-slate-900 dark:text-white tabular-nums">
                      {formatINR(item.lineTotal)}
                    </p>
                    {item.mrp > item.unitPrice && (
                      <p className="text-xs text-slate-400 line-through tabular-nums">
                        {formatINR(item.mrp * item.quantity)}
                      </p>
                    )}
                  </div>
                </div>

                <p className="mt-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  {formatINR(item.unitPrice)} each · {item.discountPercent}% off · {item.availableStock} in stock
                </p>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="inline-flex items-center rounded-xl border border-slate-300 dark:border-slate-700">
                    <button
                      type="button"
                      disabled={item.quantity <= 1}
                      onClick={() => updateQty(item.id, item.quantity - 1)}
                      className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-l-xl disabled:opacity-40"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-10 text-center text-sm font-bold tabular-nums">{item.quantity}</span>
                    <button
                      type="button"
                      disabled={item.quantity >= item.availableStock}
                      onClick={() => updateQty(item.id, item.quantity + 1)}
                      className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-r-xl disabled:opacity-40"
                      aria-label="Increase quantity"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="flex items-center gap-3 text-xs font-semibold">
                    <button
                      type="button"
                      onClick={async () => {
                        await toggleWishlist(item.productId);
                        await removeItem(item.id);
                      }}
                      className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-400 hover:text-brand-600"
                    >
                      <Heart className="h-3.5 w-3.5" /> Move to Wishlist
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="inline-flex items-center gap-1.5 text-rose-600 hover:text-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Sticky Price Summary */}
        <aside className="lg:col-span-4 lg:sticky lg:top-[170px] space-y-4">
          {/* Coupons */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-soft">
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Tag className="h-4 w-4 text-emerald-600" /> Apply Coupon Code
            </h2>
            <div className="mt-3 flex gap-2">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                placeholder="Enter code (e.g. WELCOME10)"
                className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-mono font-bold uppercase"
              />
              <button
                type="button"
                disabled={applying}
                onClick={() => applyCode(couponInput)}
                className="rounded-xl bg-navy-800 hover:bg-brand-600 px-4 py-2 text-xs font-bold text-white transition"
              >
                {applying ? '...' : 'Apply'}
              </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {coupons.slice(0, 4).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => applyCode(c.code)}
                  className="rounded-lg border border-dashed border-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-1 text-[11px] font-mono font-bold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 transition"
                >
                  {c.code}
                </button>
              ))}
            </div>
          </div>

          {/* Price breakdown */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-soft space-y-3">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-500 border-b border-slate-100 dark:border-slate-800 pb-3">
              Price Details
            </h2>
            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">Total MRP</span>
                <span className="tabular-nums font-medium">{formatINR(cart.totalMrp)}</span>
              </div>
              <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                <span>Product Discount</span>
                <span className="tabular-nums font-semibold">−{formatINR(cart.totalSavings)}</span>
              </div>
              {applied && (
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                  <span>Coupon ({applied.code})</span>
                  <span className="tabular-nums font-semibold">−{formatINR(applied.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">Delivery Charges</span>
                <span className={`tabular-nums font-semibold ${cart.shippingFee === 0 ? 'text-emerald-600' : ''}`}>
                  {cart.shippingFee === 0 ? 'FREE' : formatINR(cart.shippingFee)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">Estimated Tax (5%)</span>
                <span className="tabular-nums font-medium">{formatINR(cart.estimatedTax)}</span>
              </div>
            </div>
            <div className="border-t border-dashed border-slate-300 dark:border-slate-700 pt-3 flex justify-between items-baseline">
              <span className="text-base font-extrabold text-slate-900 dark:text-white">Total Amount</span>
              <span className="text-xl font-extrabold text-slate-900 dark:text-white tabular-nums">{formatINR(finalTotal)}</span>
            </div>
            <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 px-3 py-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
              You will save {formatINR(cart.totalSavings + discountAmt)} on this order!
            </div>
            <button
              type="button"
              onClick={() => navigate('/checkout')}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-saffron-500 hover:bg-saffron-600 py-3.5 text-sm font-extrabold text-white shadow-md shadow-saffron-500/20 transition"
            >
              Proceed to Checkout <ArrowRight className="h-4 w-4" />
            </button>
            <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
              <ShieldCheck className="h-4 w-4 text-emerald-600" /> Safe &amp; Secure · GPay / UPI / COD
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
};
