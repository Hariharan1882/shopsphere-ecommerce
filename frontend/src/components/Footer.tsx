import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Lock, Truck } from 'lucide-react';

export const Footer: React.FC = () => (
  <footer className="mt-16 bg-navy-950 text-slate-300 border-t border-white/10 no-print">
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-12">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
        <div className="col-span-2 md:col-span-1">
          <Link to="/" className="font-display text-2xl font-extrabold text-white tracking-tight">
            Shop<span className="text-saffron-400">Sphere</span>
          </Link>
          <p className="mt-3 text-sm text-slate-400 leading-relaxed">
            India&rsquo;s modern smart e-commerce storefront featuring 180+ authentic products, instant GPay/UPI checkout, and real-time order tracking.
          </p>
          <div className="mt-4 flex flex-wrap gap-2 text-[11px] font-semibold">
            <span className="rounded-md bg-white/10 px-2.5 py-1 text-white">GPay / UPI</span>
            <span className="rounded-md bg-white/10 px-2.5 py-1 text-white">VISA / Mastercard</span>
            <span className="rounded-md bg-white/10 px-2.5 py-1 text-white">Net Banking</span>
            <span className="rounded-md bg-white/10 px-2.5 py-1 text-white">COD</span>
          </div>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-white">Shop Categories</h4>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link to="/products?category=mobiles-tablets" className="hover:text-white transition">Mobiles &amp; Tablets</Link></li>
            <li><Link to="/products?category=laptops-electronics" className="hover:text-white transition">Laptops &amp; Audio</Link></li>
            <li><Link to="/products?category=fashion" className="hover:text-white transition">Fashion &amp; Bags</Link></li>
            <li><Link to="/products?category=footwear" className="hover:text-white transition">Footwear</Link></li>
            <li><Link to="/products?category=kitchen-dining" className="hover:text-white transition">Kitchen &amp; Dining</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-white">Your Account</h4>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link to="/profile" className="hover:text-white transition">Account &amp; Addresses</Link></li>
            <li><Link to="/orders" className="hover:text-white transition">Track My Orders</Link></li>
            <li><Link to="/wishlist" className="hover:text-white transition">Saved Wishlist</Link></li>
            <li><Link to="/cart" className="hover:text-white transition">Shopping Cart</Link></li>
            <li><Link to="/admin" className="hover:text-saffron-400 transition">Admin Console</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-white">Trust &amp; Security</h4>
          <ul className="mt-3 space-y-2.5 text-sm text-slate-400">
            <li className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" /> 100% Authentic Products</li>
            <li className="flex items-center gap-2"><Lock className="h-4 w-4 text-sky-400 shrink-0" /> Zero Raw Card Storage</li>
            <li className="flex items-center gap-2"><Truck className="h-4 w-4 text-saffron-400 shrink-0" /> NeonDB Live Inventory</li>
          </ul>
        </div>
      </div>

      <div className="mt-10 border-t border-white/10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
        <span>© {new Date().getFullYear()} ShopSphere Commerce Pvt. Ltd. Built with React, Spring Boot &amp; NeonDB PostgreSQL.</span>
        <span>Demo sandbox checkout — never use real card numbers.</span>
      </div>
    </div>
  </footer>
);
