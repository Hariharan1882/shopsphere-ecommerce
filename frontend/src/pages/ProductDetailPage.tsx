import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Heart, ShoppingCart, Zap, ShieldCheck, Truck, RefreshCw, MapPin,
  Tag, CheckCircle2, Minus, Plus, ChevronRight,
} from 'lucide-react';
import { catalogApi } from '../services/api';
import type { Coupon, Product, Review } from '../types';
import { formatDate, formatINR, getErrorMessage } from '../utils/format';
import { RatingPill, StarRow } from '../components/StarRating';
import { ProductCard } from '../components/ProductCard';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export const ProductDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { addToCart, toggleWishlist, isWishlisted } = useCart();
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [product, setProduct] = useState<Product | null>(null);
  const [selectedImg, setSelectedImg] = useState<string>('');
  const [related, setRelated] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [qty, setQty] = useState(1);
  const [tab, setTab] = useState<'highlights' | 'specs' | 'reviews'>('highlights');
  const [loading, setLoading] = useState(true);
  const [pin, setPin] = useState(localStorage.getItem('ss_pincode') || '560038');
  const [pinStatus, setPinStatus] = useState<string | null>(null);

  // Review form
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revComment, setRevComment] = useState('');
  const [revBusy, setRevBusy] = useState(false);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setQty(1);
    catalogApi
      .productBySlug(slug)
      .then((p) => {
        setProduct(p);
        setSelectedImg(p.primaryImage || p.images[0]?.imageUrl || '');
        return Promise.all([catalogApi.related(p.id), catalogApi.reviews(p.id), catalogApi.coupons()]);
      })
      .then(([rel, revs, coups]) => {
        setRelated(rel);
        setReviews(revs);
        setCoupons(coups);
      })
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 aspect-square rounded-3xl skeleton" />
        <div className="lg:col-span-7 space-y-4">
          <div className="h-6 w-1/4 rounded skeleton" />
          <div className="h-10 w-3/4 rounded skeleton" />
          <div className="h-8 w-1/3 rounded skeleton" />
          <div className="h-40 w-full rounded-2xl skeleton" />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-2xl font-extrabold">Product not found</h1>
        <Link to="/products" className="mt-5 inline-block rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white">
          Back to Catalog
        </Link>
      </div>
    );
  }

  const wishlisted = isWishlisted(product.id);
  const outOfStock = product.availableStock <= 0;

  const handleAdd = async () => {
    if (!isAuthenticated) return navigate(`/login?redirect=/product/${product.slug}`);
    await addToCart(product.id, qty, true);
  };

  const handleBuyNow = async () => {
    if (!isAuthenticated) return navigate(`/login?redirect=/product/${product.slug}`);
    const ok = await addToCart(product.id, qty, false);
    if (ok) navigate('/checkout');
  };

  const checkPin = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = pin.replace(/\D/g, '');
    if (clean.length !== 6) {
      setPinStatus('Please enter a valid 6-digit Indian PIN code.');
      return;
    }
    localStorage.setItem('ss_pincode', clean);
    const eta = new Date();
    eta.setDate(eta.getDate() + 3);
    setPinStatus(`Express delivery available to ${clean} — Arrives by ${eta.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}. Cash on Delivery eligible.`);
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) return navigate(`/login?redirect=/product/${product.slug}`);
    setRevBusy(true);
    try {
      const r = await catalogApi.addReview(product.id, { rating: revRating, title: revTitle, comment: revComment });
      setReviews((prev) => [r, ...prev]);
      setRevTitle('');
      setRevComment('');
      showToast('Thank you! Your review has been published.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setRevBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-6 space-y-10">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-500">
        <Link to="/" className="hover:text-brand-600">Home</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link to={`/products?category=${product.categorySlug}`} className="hover:text-brand-600">{product.categoryName}</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="text-slate-900 dark:text-slate-200 truncate max-w-xs">{product.name}</span>
      </nav>

      {/* Main Two-Column Showcase */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Gallery */}
        <div className="lg:col-span-5 lg:sticky lg:top-[170px] space-y-4">
          <div className="relative overflow-hidden rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 sm:p-10 aspect-square shadow-soft flex items-center justify-center">
            {product.badge && (
              <span className="absolute left-4 top-4 rounded-lg bg-saffron-500 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-white shadow-sm">
                {product.badge}
              </span>
            )}
            <button
              type="button"
              onClick={() => isAuthenticated ? toggleWishlist(product.id) : navigate('/login')}
              aria-label="Toggle wishlist"
              className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white dark:bg-slate-800 shadow-md ring-1 ring-slate-200 dark:ring-slate-700 hover:scale-105 transition"
            >
              <Heart className={`h-5 w-5 ${wishlisted ? 'fill-rose-500 text-rose-500' : 'text-slate-500'}`} />
            </button>
            <img
              src={selectedImg || product.primaryImage}
              alt={product.name}
              className="h-full w-full object-contain transition-transform duration-300 hover:scale-105"
            />
          </div>

          {product.images.length > 1 && (
            <div className="flex items-center gap-3 overflow-x-auto pb-1">
              {product.images.map((im) => (
                <button
                  key={im.id}
                  type="button"
                  onClick={() => setSelectedImg(im.imageUrl)}
                  className={`h-20 w-20 shrink-0 rounded-2xl border-2 bg-white dark:bg-slate-900 p-2 transition ${
                    selectedImg === im.imageUrl ? 'border-brand-600 shadow-sm' : 'border-slate-200 dark:border-slate-800 opacity-75 hover:opacity-100'
                  }`}
                >
                  <img src={im.imageUrl} alt={im.altText || product.name} className="h-full w-full object-contain" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Details */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8 shadow-soft">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Link
                to={`/products?brand=${encodeURIComponent(product.brand)}`}
                className="text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-blue-400 hover:underline"
              >
                {product.brand}
              </Link>
              <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 dark:bg-blue-950/50 px-2.5 py-0.5 text-[11px] font-bold text-brand-700 dark:text-blue-300">
                <ShieldCheck className="h-3.5 w-3.5" /> ShopSphere Assured
              </span>
            </div>

            <h1 className="mt-2 font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white leading-tight">
              {product.name}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-4">
              <RatingPill rating={product.ratingAvg} count={product.reviewCount} size="md" />
              <span className="text-xs font-medium text-slate-500">SKU: {product.sku}</span>
              <span className={`text-xs font-bold ${outOfStock ? 'text-rose-600' : 'text-emerald-600 dark:text-emerald-400'}`}>
                {outOfStock ? 'Out of Stock' : `In Stock (${product.availableStock} units)`}
              </span>
            </div>

            {/* Pricing */}
            <div className="mt-5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 p-4 border border-slate-100 dark:border-slate-800">
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                  {formatINR(product.price)}
                </span>
                {product.mrp > product.price && (
                  <>
                    <span className="text-base text-slate-400 line-through tabular-nums">{formatINR(product.mrp)}</span>
                    <span className="rounded-md bg-emerald-100 dark:bg-emerald-950/70 px-2.5 py-0.5 text-sm font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums">
                      {product.discountPercent}% OFF
                    </span>
                  </>
                )}
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Inclusive of all applicable taxes · Free express shipping on orders over ₹499
              </p>
            </div>

            {/* Available Offers */}
            {coupons.length > 0 && (
              <div className="mt-5">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Available Bank &amp; Coupon Offers</h2>
                <ul className="space-y-1.5">
                  {coupons.slice(0, 3).map((c) => (
                    <li key={c.id} className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300">
                      <Tag className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>
                        <strong className="font-mono text-emerald-700 dark:text-emerald-400">{c.code}</strong>: {c.description}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Quantity + Primary CTAs */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="p-3 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-l-xl"
                  aria-label="Decrease quantity"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-10 text-center text-sm font-bold tabular-nums">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(product.availableStock || 1, q + 1))}
                  className="p-3 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-r-xl"
                  aria-label="Increase quantity"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <button
                type="button"
                disabled={outOfStock}
                onClick={handleAdd}
                className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-2 rounded-xl bg-navy-800 hover:bg-brand-600 dark:bg-brand-600 dark:hover:bg-brand-500 px-6 py-3.5 text-sm font-bold text-white shadow-md transition disabled:opacity-40"
              >
                <ShoppingCart className="h-4 w-4" /> Add to Cart
              </button>
              <button
                type="button"
                disabled={outOfStock}
                onClick={handleBuyNow}
                className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-2 rounded-xl bg-saffron-500 hover:bg-saffron-600 px-6 py-3.5 text-sm font-bold text-white shadow-md shadow-saffron-500/20 transition disabled:opacity-40"
              >
                <Zap className="h-4 w-4 fill-current" /> Buy Now
              </button>
            </div>

            {/* Pincode Checker */}
            <form onSubmit={checkPin} className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800">
              <label htmlFor="detail-pin" className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-brand-600" /> Check Delivery Availability
              </label>
              <div className="mt-2 flex gap-2 max-w-sm">
                <input
                  id="detail-pin"
                  type="text"
                  maxLength={6}
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter 6-digit PIN"
                  className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm tabular-nums"
                />
                <button type="submit" className="rounded-xl bg-slate-900 dark:bg-slate-700 px-4 py-2 text-xs font-bold text-white hover:opacity-90">
                  Check
                </button>
              </div>
              {pinStatus && <p className="mt-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">{pinStatus}</p>}
            </form>

            {/* Policies */}
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3 pt-5 border-t border-slate-200 dark:border-slate-800 text-xs">
              <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                <Truck className="h-4 w-4 text-brand-600 shrink-0" />
                <span>Free Express Delivery</span>
              </div>
              <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                <RefreshCw className="h-4 w-4 text-saffron-500 shrink-0" />
                <span>{product.returnPolicy || '7 Days Easy Replacement'}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>{product.warrantyInfo || '1 Year Warranty'}</span>
              </div>
            </div>
          </div>

          {/* Tabbed Details */}
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-soft overflow-hidden">
            <div className="flex border-b border-slate-200 dark:border-slate-800 px-6">
              {([
                { id: 'highlights', label: 'Highlights & Description' },
                { id: 'specs', label: 'Specifications' },
                { id: 'reviews', label: `Customer Reviews (${reviews.length})` },
              ] as const).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`relative px-4 py-4 text-sm font-bold transition ${
                    tab === t.id ? 'text-brand-600 dark:text-blue-400' : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  {t.label}
                  {tab === t.id && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-600 dark:bg-blue-400" />}
                </button>
              ))}
            </div>

            <div className="p-6">
              {tab === 'highlights' && (
                <div className="space-y-4">
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{product.description}</p>
                  {product.highlights.length > 0 && (
                    <ul className="space-y-2 pt-2">
                      {product.highlights.map((h, i) => (
                        <li key={i} className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300">
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {tab === 'specs' && (
                <div className="table-wrapper" role="region" aria-label="Product specifications" tabIndex={0}>
                  <table className="w-full text-sm">
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {Object.entries(product.specs).map(([k, v]) => (
                        <tr key={k}>
                          <th scope="row" className="py-3 pr-4 text-left font-semibold text-slate-500 w-44">{k}</th>
                          <td className="py-3 text-slate-900 dark:text-slate-100">{v}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {tab === 'reviews' && (
                <div className="space-y-6">
                  {/* Write review form */}
                  <form onSubmit={submitReview} className="rounded-2xl bg-slate-50 dark:bg-slate-800/40 p-5 space-y-3 border border-slate-200/70 dark:border-slate-700">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">Write a Review</h3>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-slate-500">Your Rating:</span>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setRevRating(n)}
                          className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                            n <= revRating ? 'bg-amber-400 text-slate-950' : 'bg-slate-200 dark:bg-slate-700 text-slate-500'
                          }`}
                        >
                          {n}★
                        </button>
                      ))}
                    </div>
                    <input
                      required
                      value={revTitle}
                      onChange={(e) => setRevTitle(e.target.value)}
                      placeholder="Review headline (e.g. Superb battery life)"
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm"
                    />
                    <textarea
                      required
                      rows={3}
                      value={revComment}
                      onChange={(e) => setRevComment(e.target.value)}
                      placeholder="Share your honest experience with this product..."
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm"
                    />
                    <button
                      type="submit"
                      disabled={revBusy}
                      className="rounded-xl bg-brand-600 hover:bg-brand-700 px-5 py-2 text-xs font-bold text-white transition disabled:opacity-60"
                    >
                      {revBusy ? 'Publishing...' : 'Submit Review'}
                    </button>
                  </form>

                  {/* Review list */}
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {reviews.length === 0 ? (
                      <p className="py-6 text-center text-sm text-slate-500">Be the first to review this product!</p>
                    ) : (
                      reviews.map((r) => (
                        <div key={r.id} className="py-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <StarRow rating={r.rating} size={14} />
                              <span className="text-sm font-bold text-slate-900 dark:text-white">{r.title}</span>
                            </div>
                            <span className="text-xs text-slate-400">{formatDate(r.createdAt)}</span>
                          </div>
                          <p className="mt-1.5 text-sm text-slate-700 dark:text-slate-300">{r.comment}</p>
                          <p className="mt-1.5 text-xs text-slate-500 flex items-center gap-2">
                            <span>{r.userName}</span>
                            {r.verifiedPurchase && (
                              <span className="inline-flex items-center gap-0.5 text-emerald-600 font-semibold">
                                <CheckCircle2 className="h-3 w-3" /> Verified Buyer
                              </span>
                            )}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section>
          <h2 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white mb-5">
            Similar Products You May Like
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {related.slice(0, 4).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
