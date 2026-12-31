import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, Zap, Truck, ShieldCheck, RefreshCw, CreditCard, Tag, Copy, Check,
} from 'lucide-react';
import { catalogApi } from '../services/api';
import type { Category, Coupon, Product } from '../types';
import { HeroCarousel } from '../components/HeroCarousel';
import { ProductCard } from '../components/ProductCard';
import { ProductGridSkeleton } from '../components/SkeletonCard';
import { useToast } from '../context/ToastContext';

const useCountdown = () => {
  const [secs, setSecs] = useState(5 * 3600 + 42 * 60 + 18);
  useEffect(() => {
    const id = window.setInterval(() => setSecs((s) => (s > 0 ? s - 1 : 6 * 3600)), 1000);
    return () => window.clearInterval(id);
  }, []);
  const h = String(Math.floor(secs / 3600)).padStart(2, '0');
  const m = String(Math.floor((secs % 3600) / 60)).padStart(2, '0');
  const s = String(secs % 60).padStart(2, '0');
  return { h, m, s };
};

export const HomePage: React.FC = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [flashDeals, setFlashDeals] = useState<Product[]>([]);
  const [featured, setFeatured] = useState<Product[]>([]);
  const [latest, setLatest] = useState<Product[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [activeTab, setActiveTab] = useState('all');
  const [tabProducts, setTabProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const { h, m, s } = useCountdown();
  const { showToast } = useToast();

  useEffect(() => {
    Promise.all([
      catalogApi.categories(),
      catalogApi.flashDeals(),
      catalogApi.featured(),
      catalogApi.products({ sortBy: 'rating', size: 8 }),
      catalogApi.coupons(),
    ])
      .then(([cats, flash, feat, top, coups]) => {
        setCategories(cats);
        setFlashDeals(flash);
        setFeatured(feat);
        setTabProducts(feat.slice(0, 8));
        setLatest(top.content);
        setCoupons(coups);
      })
      .finally(() => setLoading(false));
  }, []);

  const switchTab = async (slug: string) => {
    setActiveTab(slug);
    if (slug === 'all') {
      setTabProducts(featured.slice(0, 8));
      return;
    }
    try {
      const res = await catalogApi.products({ category: slug, size: 8, sortBy: 'rating' });
      setTabProducts(res.content);
    } catch { /* ignore */ }
  };

  const copyCoupon = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    showToast(`Coupon ${code} copied! Apply it in cart or checkout.`, 'success');
    window.setTimeout(() => setCopiedCode(null), 2000);
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-6 space-y-12">
      {/* Hero Carousel */}
      <HeroCarousel />

      {/* Trust Features Bar */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          { icon: Truck, title: 'Free Express Delivery', sub: 'On all orders above ₹499', color: 'text-brand-600 bg-blue-50 dark:bg-blue-950/50 dark:text-blue-400' },
          { icon: CreditCard, title: 'GPay / UPI & COD', sub: 'Instant UPI, Cards & Pay on Delivery', color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 dark:text-emerald-400' },
          { icon: RefreshCw, title: '7-Day Easy Returns', sub: 'Hassle-free doorstep replacement', color: 'text-saffron-600 bg-saffron-50 dark:bg-saffron-950/50 dark:text-saffron-400' },
          { icon: ShieldCheck, title: '100% Genuine Brands', sub: 'Verified quality & manufacturer warranty', color: 'text-navy-800 bg-slate-100 dark:bg-slate-800 dark:text-slate-200' },
        ].map((item) => (
          <div
            key={item.title}
            className="flex items-center gap-3.5 rounded-2xl bg-white dark:bg-slate-900 p-4 border border-slate-200/80 dark:border-slate-800 shadow-soft"
          >
            <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${item.color}`}>
              <item.icon className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">{item.title}</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{item.sub}</p>
            </div>
          </div>
        ))}
      </section>

      {/* Shop by Category Grid */}
      <section>
        <div className="flex items-end justify-between mb-5">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Shop by Category
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Explore {categories.reduce((a, c) => a + c.productCount, 0)}+ curated products across {categories.length} departments
            </p>
          </div>
          <Link to="/products" className="inline-flex items-center gap-1 text-sm font-bold text-brand-600 dark:text-blue-400 hover:underline">
            View All <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 sm:gap-4">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/products?category=${cat.slug}`}
              className="group flex flex-col items-center rounded-2xl bg-white dark:bg-slate-900 p-4 border border-slate-200/80 dark:border-slate-800 shadow-soft hover:shadow-card hover:-translate-y-0.5 hover:border-brand-300 dark:hover:border-brand-700 transition-all text-center"
            >
              <div className="aspect-square w-20 sm:w-24 rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-2.5 overflow-hidden">
                <img
                  src={cat.imageUrl || '/images/banners/electronics.jpg'}
                  alt={cat.name}
                  loading="lazy"
                  className="h-full w-full object-contain group-hover:scale-110 transition-transform duration-300"
                />
              </div>
              <h3 className="mt-3 text-sm font-bold text-slate-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-blue-400">
                {cat.name}
              </h3>
              <span className="mt-0.5 text-[11px] font-medium text-slate-500 tabular-nums">
                {cat.productCount} products
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Flash Deals Section with Live Countdown */}
      <section className="rounded-3xl bg-gradient-to-br from-navy-900 via-navy-800 to-navy-950 p-5 sm:p-8 text-white shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex flex-wrap items-center gap-4">
            <div className="inline-flex items-center gap-2 rounded-xl bg-saffron-500 px-3.5 py-2 font-display text-sm font-extrabold uppercase tracking-wide shadow-lg shadow-saffron-500/30">
              <Zap className="h-4 w-4 fill-current" /> Flash Deals
            </div>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-extrabold">Today&rsquo;s Best Drops</h2>
              <p className="text-xs text-slate-300">Limited inventory · Extra discounts live now</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 text-sm font-bold tabular-nums">
              <span className="text-xs uppercase tracking-wide text-slate-300 mr-1">Ends in</span>
              {[h, m, s].map((unit, i) => (
                <React.Fragment key={i}>
                  <span className="rounded-lg bg-white/15 px-2.5 py-1.5 text-base font-extrabold backdrop-blur-sm">
                    {unit}
                  </span>
                  {i < 2 && <span className="text-saffron-400 font-bold">:</span>}
                </React.Fragment>
              ))}
            </div>
            <Link
              to="/products?flashDeal=true"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-white text-navy-900 hover:bg-slate-100 px-4 py-2 text-xs font-bold transition"
            >
              See All Deals <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
        {loading ? (
          <ProductGridSkeleton count={4} />
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {flashDeals.slice(0, 4).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>

      {/* Bank / Coupon Offers Strip */}
      {coupons.length > 0 && (
        <section>
          <div className="flex items-center gap-2 mb-4">
            <Tag className="h-5 w-5 text-emerald-600" />
            <h2 className="font-display text-xl font-extrabold text-slate-900 dark:text-white">
              Exclusive Coupons &amp; Offers
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {coupons.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => copyCoupon(c.code)}
                className="group flex flex-col justify-between rounded-2xl border border-dashed border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 p-4 text-left hover:bg-emerald-100/70 dark:hover:bg-emerald-950/50 transition"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-extrabold tracking-wider text-emerald-800 dark:text-emerald-300">
                      {c.code}
                    </span>
                    {copiedCode === c.code ? (
                      <Check className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 text-emerald-600 opacity-70 group-hover:opacity-100" />
                    )}
                  </div>
                  <p className="mt-1.5 text-xs text-slate-700 dark:text-slate-300 leading-snug">{c.description}</p>
                </div>
                <span className="mt-3 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                  Min order ₹{c.minOrderAmount} · Tap to copy
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Featured Products with Category Tabs */}
      <section>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Featured &amp; Trending
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Handpicked bestsellers rated highest by ShopSphere customers</p>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {[
              { slug: 'all', label: 'All' },
              { slug: 'mobiles-tablets', label: 'Mobiles' },
              { slug: 'laptops-electronics', label: 'Tech & Audio' },
              { slug: 'fashion', label: 'Fashion' },
              { slug: 'footwear', label: 'Footwear' },
              { slug: 'watches-accessories', label: 'Watches' },
              { slug: 'kitchen-dining', label: 'Kitchen' },
            ].map((t) => (
              <button
                key={t.slug}
                type="button"
                onClick={() => switchTab(t.slug)}
                className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                  activeTab === t.slug
                    ? 'bg-navy-800 text-white dark:bg-brand-600 shadow-sm'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-brand-400'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
        {loading ? (
          <ProductGridSkeleton count={8} />
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
            {tabProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>

      {/* Split Promo Bento */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Link
          to="/products?category=fashion"
          className="group relative overflow-hidden rounded-3xl h-64 sm:h-72 shadow-card"
        >
          <img
            src="/images/banners/fashion.jpg"
            alt="Fashion Collection"
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-navy-950/80 via-navy-950/35 to-transparent flex items-center p-8">
            <div className="max-w-xs text-white">
              <span className="text-[11px] font-bold uppercase tracking-widest text-saffron-400">Style Edit</span>
              <h3 className="mt-2 font-display text-2xl sm:text-3xl font-extrabold leading-tight">
                Curated Fashion &amp; Bags
              </h3>
              <p className="mt-2 text-xs text-slate-200">Minimum 20% off new-season essentials.</p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-white group-hover:text-saffron-300">
                Shop Now <ArrowRight className="h-4 w-4" />
              </span>
            </div>
          </div>
        </Link>

        <Link
          to="/products?category=home-living"
          className="group relative overflow-hidden rounded-3xl h-64 sm:h-72 shadow-card"
        >
          <img
            src="/images/banners/home.jpg"
            alt="Home and Living Studio"
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-navy-950/80 via-navy-950/35 to-transparent flex items-center p-8">
            <div className="max-w-xs text-white">
              <span className="text-[11px] font-bold uppercase tracking-widest text-emerald-400">Home Upgrade</span>
              <h3 className="mt-2 font-display text-2xl sm:text-3xl font-extrabold leading-tight">
                Modern Home &amp; Kitchen
              </h3>
              <p className="mt-2 text-xs text-slate-200">Upgrade your space with designer pieces.</p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-white group-hover:text-emerald-300">
                Explore Studio <ArrowRight className="h-4 w-4" />
              </span>
            </div>
          </div>
        </Link>
      </section>

      {/* Top Rated Across Store */}
      <section>
        <div className="flex items-end justify-between mb-5">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Top Rated Picks
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Customer favorites backed by verified reviews</p>
          </div>
          <Link to="/products?sortBy=rating" className="inline-flex items-center gap-1 text-sm font-bold text-brand-600 dark:text-blue-400 hover:underline">
            Explore All <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        {loading ? (
          <ProductGridSkeleton count={8} />
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
            {latest.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
