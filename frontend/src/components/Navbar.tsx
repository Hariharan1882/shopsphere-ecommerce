import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Search, ShoppingCart, Heart, Bell, Sun, Moon, MapPin,
  User as UserIcon, LogOut, Package, LayoutDashboard, ChevronDown,
  Truck, ShieldCheck, RefreshCw, X,
} from 'lucide-react';
import { catalogApi, notificationApi } from '../services/api';
import type { Category, NotificationItem, Product } from '../types';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useTheme } from '../context/ThemeContext';
import { formatINR } from '../utils/format';
import { CategoryIcon } from './CategoryIcon';

export const Navbar: React.FC = () => {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { cart, wishlist, setDrawerOpen } = useCart();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const [categories, setCategories] = useState<Category[]>([]);
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<Product[]>([]);
  const [showSuggest, setShowSuggest] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [pincode, setPincode] = useState(() => localStorage.getItem('ss_pincode') || '560038');
  const [pinModal, setPinModal] = useState(false);
  const [pinInput, setPinInput] = useState(pincode);

  const searchRef = useRef<HTMLDivElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    catalogApi.categories().then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      setUnreadCount(0);
      setNotifications([]);
      return;
    }
    notificationApi.unreadCount().then(setUnreadCount).catch(() => {});
  }, [isAuthenticated, location.pathname]);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      return;
    }
    const timer = window.setTimeout(() => {
      catalogApi
        .products({ q: trimmed, size: 6 })
        .then((res) => setSuggestions(res.content))
        .catch(() => {});
    }, 220);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setShowSuggest(false);
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) setAccountOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setShowSuggest(false);
    const trimmed = query.trim();
    navigate(trimmed ? `/products?q=${encodeURIComponent(trimmed)}` : '/products');
  };

  const openNotifications = async () => {
    const next = !notifOpen;
    setNotifOpen(next);
    if (next && isAuthenticated) {
      try {
        const list = await notificationApi.list();
        setNotifications(list);
      } catch { /* ignore */ }
    }
  };

  const markAllRead = async () => {
    await notificationApi.markAllRead();
    setUnreadCount(0);
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const savePincode = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = pinInput.replace(/\D/g, '').slice(0, 6);
    if (cleaned.length === 6) {
      setPincode(cleaned);
      localStorage.setItem('ss_pincode', cleaned);
      setPinModal(false);
    }
  };

  const activeCategorySlug = new URLSearchParams(location.search).get('category') || '';

  return (
    <header className="sticky top-0 z-50 w-full no-print">
      {/* Top utility announcement strip */}
      <div className="bg-navy-950 text-slate-200 text-[11px] border-b border-white/10">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between px-4 sm:px-6 h-8">
          <div className="flex items-center gap-5 overflow-hidden">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <Truck className="h-3.5 w-3.5 text-saffron-400" /> Free express delivery on orders over ₹499
            </span>
            <span className="hidden md:inline-flex items-center gap-1.5 whitespace-nowrap text-slate-300">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" /> GPay / UPI • Cards • Cash on Delivery
            </span>
            <span className="hidden lg:inline-flex items-center gap-1.5 whitespace-nowrap text-slate-300">
              <RefreshCw className="h-3.5 w-3.5 text-sky-400" /> 7-Day easy replacement guarantee
            </span>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-1 text-slate-300 hover:text-white transition"
              aria-label="Toggle color theme"
            >
              {theme === 'light' ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{theme === 'light' ? 'Dark' : 'Light'}</span>
            </button>
            {isAdmin && (
              <Link to="/admin" className="text-saffron-400 hover:text-saffron-300 font-semibold">
                Admin Console
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Main Header */}
      <div className="bg-navy-900 dark:bg-slate-950/95 text-white shadow-md backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] items-center gap-3 sm:gap-5 px-4 sm:px-6 h-[68px]">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-saffron-500 shadow-lg shadow-brand-500/20">
              <svg viewBox="0 0 24 24" className="h-5 w-5 text-white fill-none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <path d="M16 10a4 4 0 01-8 0" />
              </svg>
            </div>
            <div className="leading-none">
              <span className="font-display text-xl font-extrabold tracking-tight text-white">
                Shop<span className="text-saffron-400">Sphere</span>
              </span>
              <span className="block text-[10px] font-medium tracking-wider uppercase text-slate-400 mt-0.5">
                Smart Retail
              </span>
            </div>
          </Link>

          {/* Delivery Pincode */}
          <button
            type="button"
            onClick={() => { setPinInput(pincode); setPinModal(true); }}
            className="hidden xl:flex items-center gap-2 rounded-xl px-2.5 py-1.5 hover:bg-white/10 transition text-left shrink-0"
          >
            <MapPin className="h-4 w-4 text-saffron-400" />
            <div className="leading-tight">
              <span className="block text-[10px] text-slate-400">Deliver to</span>
              <span className="text-xs font-bold tabular-nums">{pincode}</span>
            </div>
          </button>

          {/* Live Search Bar */}
          <div ref={searchRef} className="relative flex-1 max-w-2xl">
            <search>
              <form onSubmit={handleSearch} className="relative flex items-center">
                <label htmlFor="global-search" className="sr-only">Search products, brands and categories</label>
                <input
                  id="global-search"
                  type="search"
                  value={query}
                  onFocus={() => setShowSuggest(true)}
                  onChange={(e) => { setQuery(e.target.value); setShowSuggest(true); }}
                  placeholder="Search for smartphones, laptops, shoes, watches, kitchenware..."
                  className="w-full rounded-xl bg-white dark:bg-slate-900 py-2.5 pl-4 pr-12 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 ring-1 ring-transparent focus:ring-2 focus:ring-saffron-400 focus:outline-none shadow-inner"
                />
                <button
                  type="submit"
                  aria-label="Search"
                  className="absolute right-1.5 flex h-8 w-9 items-center justify-center rounded-lg bg-saffron-500 hover:bg-saffron-600 text-white transition"
                >
                  <Search className="h-4 w-4" />
                </button>
              </form>
            </search>

            {/* Live Autocomplete Dropdown */}
            {showSuggest && query.trim().length >= 2 && (
              <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 overflow-hidden rounded-2xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-elevated ring-1 ring-slate-200 dark:ring-slate-700">
                {suggestions.length === 0 ? (
                  <div className="px-4 py-6 text-center text-sm text-slate-500">
                    No instant matches for &ldquo;{query}&rdquo;. Press Enter to browse all products.
                  </div>
                ) : (
                  <ul>
                    {suggestions.map((p) => (
                      <li key={p.id}>
                        <Link
                          to={`/product/${p.slug}`}
                          onClick={() => setShowSuggest(false)}
                          className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/80 transition"
                        >
                          <img
                            src={p.primaryImage}
                            alt={p.name}
                            className="h-10 w-10 rounded-lg bg-slate-100 dark:bg-slate-800 object-contain p-1 shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold">{p.name}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {p.brand} · {p.categoryName}
                            </p>
                          </div>
                          <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400 tabular-nums shrink-0">
                            {formatINR(p.price)}
                          </span>
                        </Link>
                      </li>
                    ))}
                    <li className="border-t border-slate-100 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={handleSearch}
                        className="w-full px-4 py-2.5 text-center text-xs font-semibold text-brand-600 dark:text-blue-400 hover:bg-brand-50 dark:hover:bg-slate-800 transition"
                      >
                        View all results for &ldquo;{query}&rdquo;
                      </button>
                    </li>
                  </ul>
                )}
              </div>
            )}
          </div>

          {/* Action icons */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {/* Notifications */}
            {isAuthenticated && (
              <div ref={notifRef} className="relative">
                <button
                  type="button"
                  onClick={openNotifications}
                  aria-label="Notifications"
                  className="relative flex h-10 w-10 items-center justify-center rounded-xl hover:bg-white/10 transition"
                >
                  <Bell className="h-5 w-5" />
                  {unreadCount > 0 && (
                    <span className="absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-saffron-500 px-1 text-[10px] font-bold text-white tabular-nums">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>
                {notifOpen && (
                  <div className="absolute right-0 top-[calc(100%+8px)] z-50 w-80 overflow-hidden rounded-2xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-elevated ring-1 ring-slate-200 dark:ring-slate-700">
                    <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 px-4 py-3">
                      <span className="text-sm font-bold">Notifications</span>
                      {unreadCount > 0 && (
                        <button type="button" onClick={markAllRead} className="text-xs font-semibold text-brand-600 hover:underline">
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                      {notifications.length === 0 ? (
                        <p className="p-6 text-center text-xs text-slate-500">You&rsquo;re all caught up!</p>
                      ) : (
                        notifications.map((n) => (
                          <Link
                            key={n.id}
                            to={n.link || '/orders'}
                            onClick={() => setNotifOpen(false)}
                            className={`block px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition ${!n.isRead ? 'bg-blue-50/60 dark:bg-blue-950/30' : ''}`}
                          >
                            <p className="text-xs font-bold">{n.title}</p>
                            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">{n.message}</p>
                          </Link>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Wishlist */}
            <Link
              to="/wishlist"
              aria-label="Wishlist"
              className="relative flex h-10 w-10 items-center justify-center rounded-xl hover:bg-white/10 transition"
            >
              <Heart className="h-5 w-5" />
              {wishlist.length > 0 && (
                <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white tabular-nums">
                  {wishlist.length}
                </span>
              )}
            </Link>

            {/* Cart */}
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open shopping cart"
              className="relative flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/20 px-3 py-2 text-sm font-semibold transition"
            >
              <ShoppingCart className="h-5 w-5 text-saffron-400" />
              <span className="hidden md:inline">Cart</span>
              <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-saffron-500 px-1.5 text-[11px] font-bold text-white tabular-nums">
                {cart?.totalItems || 0}
              </span>
            </button>

            {/* Account */}
            {isAuthenticated && user ? (
              <div ref={accountRef} className="relative">
                <button
                  type="button"
                  onClick={() => setAccountOpen(!accountOpen)}
                  className="flex items-center gap-2 rounded-xl px-2.5 py-1.5 hover:bg-white/10 transition"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">
                    {user.fullName.charAt(0).toUpperCase()}
                  </div>
                  <div className="hidden lg:block text-left leading-tight">
                    <span className="block text-[10px] text-slate-400">Hello,</span>
                    <span className="text-xs font-bold max-w-[90px] truncate block">{user.fullName.split(' ')[0]}</span>
                  </div>
                  <ChevronDown className="hidden lg:block h-3.5 w-3.5 text-slate-400" />
                </button>
                {accountOpen && (
                  <div className="absolute right-0 top-[calc(100%+8px)] z-50 w-56 overflow-hidden rounded-2xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-elevated ring-1 ring-slate-200 dark:ring-slate-700 py-1.5">
                    <div className="border-b border-slate-100 dark:border-slate-800 px-4 py-2.5">
                      <p className="text-sm font-bold truncate">{user.fullName}</p>
                      <p className="text-xs text-slate-500 truncate">{user.email}</p>
                    </div>
                    <Link to="/profile" onClick={() => setAccountOpen(false)} className="flex items-center gap-2.5 px-4 py-2 text-sm hover:bg-slate-50 dark:hover:bg-slate-800">
                      <UserIcon className="h-4 w-4 text-slate-400" /> My Profile
                    </Link>
                    <Link to="/orders" onClick={() => setAccountOpen(false)} className="flex items-center gap-2.5 px-4 py-2 text-sm hover:bg-slate-50 dark:hover:bg-slate-800">
                      <Package className="h-4 w-4 text-slate-400" /> My Orders
                    </Link>
                    <Link to="/wishlist" onClick={() => setAccountOpen(false)} className="flex items-center gap-2.5 px-4 py-2 text-sm hover:bg-slate-50 dark:hover:bg-slate-800">
                      <Heart className="h-4 w-4 text-slate-400" /> Saved Wishlist
                    </Link>
                    {isAdmin && (
                      <Link to="/admin" onClick={() => setAccountOpen(false)} className="flex items-center gap-2.5 px-4 py-2 text-sm font-semibold text-brand-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-slate-800">
                        <LayoutDashboard className="h-4 w-4" /> Admin Dashboard
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => { setAccountOpen(false); logout(); navigate('/'); }}
                      className="flex w-full items-center gap-2.5 px-4 py-2 text-sm text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    >
                      <LogOut className="h-4 w-4" /> Sign Out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link
                to="/login"
                className="rounded-xl bg-brand-600 hover:bg-brand-500 px-4 py-2 text-sm font-semibold text-white transition whitespace-nowrap"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Category Navigation Strip */}
      <nav aria-label="Product categories" className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="mx-auto flex max-w-[1440px] items-center gap-1 overflow-x-auto no-scrollbar px-4 sm:px-6 h-11">
          <Link
            to="/products"
            className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              location.pathname === '/products' && !activeCategorySlug
                ? 'bg-navy-800 text-white dark:bg-brand-600'
                : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            All Products
          </Link>
          <Link
            to="/products?flashDeal=true"
            className="shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold text-saffron-600 dark:text-saffron-400 hover:bg-saffron-50 dark:hover:bg-saffron-950/30 transition"
          >
            Flash Deals
          </Link>
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/products?category=${cat.slug}`}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                activeCategorySlug === cat.slug
                  ? 'bg-brand-50 text-brand-700 ring-1 ring-brand-200 dark:bg-brand-950/60 dark:text-blue-300 dark:ring-brand-800'
                  : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <CategoryIcon name={cat.iconName} className="h-3.5 w-3.5 opacity-75" />
              {cat.name}
            </Link>
          ))}
        </div>
      </nav>

      {/* Pincode Modal */}
      {pinModal && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <form onSubmit={savePincode} className="relative w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-elevated ring-1 ring-slate-200 dark:ring-slate-800">
            <button type="button" onClick={() => setPinModal(false)} className="absolute right-4 top-4 text-slate-400 hover:text-slate-600">
              <X className="h-4 w-4" />
            </button>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Choose delivery location</h3>
            <p className="mt-1 text-xs text-slate-500">Enter your 6-digit Indian PIN code to check delivery speed.</p>
            <label htmlFor="pincode-modal-input" className="mt-4 block text-xs font-semibold text-slate-700 dark:text-slate-300">PIN Code</label>
            <input
              id="pincode-modal-input"
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
              placeholder="e.g. 560038"
              className="mt-1.5 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm font-semibold tabular-nums text-slate-900 dark:text-white focus:border-brand-500 focus:outline-none"
            />
            <button type="submit" className="mt-4 w-full rounded-xl bg-brand-600 hover:bg-brand-700 py-2.5 text-sm font-semibold text-white transition">
              Apply PIN Code
            </button>
          </form>
        </div>
      )}
    </header>
  );
};
