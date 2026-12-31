import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  IndianRupee, ShoppingBag, Package, Users, AlertTriangle, Download, ArrowRight,
} from 'lucide-react';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, BarChart, Bar,
} from 'recharts';
import { adminApi } from '../../services/api';
import type { AdminDashboard } from '../../types';
import { formatDate, formatINR, paymentMethodLabel, statusBadgeClass } from '../../utils/format';

export const AdminDashboardPage: React.FC = () => {
  const [data, setData] = useState<AdminDashboard | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi.dashboard().then(setData).finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => <div key={i} className="h-28 rounded-2xl skeleton" />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-80 rounded-2xl skeleton" />
          <div className="h-80 rounded-2xl skeleton" />
        </div>
      </div>
    );
  }

  if (!data) return null;

  const kpis = [
    { label: 'Total Revenue', value: formatINR(data.totalRevenue), sub: `${data.deliveredOrders} delivered orders`, icon: IndianRupee, tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400' },
    { label: 'Total Orders', value: String(data.totalOrders), sub: `${data.pendingOrders} awaiting fulfillment`, icon: ShoppingBag, tone: 'bg-blue-50 text-brand-600 dark:bg-blue-950/60 dark:text-blue-400' },
    { label: 'Active Products', value: String(data.totalProducts), sub: `${data.lowStockProducts} low stock alerts`, icon: Package, tone: 'bg-saffron-50 text-saffron-600 dark:bg-saffron-950/60 dark:text-saffron-400' },
    { label: 'Customers', value: String(data.totalCustomers), sub: `${data.cancelledOrders} cancelled orders`, icon: Users, tone: 'bg-slate-100 text-navy-800 dark:bg-slate-800 dark:text-slate-200' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Executive Dashboard
          </h1>
          <p className="text-xs text-slate-500 mt-1">Live store metrics powered directly by NeonDB PostgreSQL</p>
        </div>
        <button
          type="button"
          onClick={() => adminApi.exportOrdersCsv()}
          className="inline-flex items-center gap-2 rounded-xl bg-navy-800 hover:bg-brand-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition"
        >
          <Download className="h-4 w-4" /> Export Sales CSV
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-soft">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{k.label}</p>
                <p className="mt-2 font-display text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                  {k.value}
                </p>
              </div>
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${k.tone}`}>
                <k.icon className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 text-xs text-slate-500 flex items-center gap-1">
              {k.label === 'Active Products' && data.lowStockProducts > 0 && (
                <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
              )}
              {k.sub}
            </p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-soft">
          <h2 className="text-sm font-extrabold text-slate-900 dark:text-white mb-4">Revenue Trend</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.revenueTrend.length ? data.revenueTrend : [{ label: 'Today', revenue: 0 }]}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} />
                <Tooltip formatter={(val: number) => formatINR(val)} />
                <Area type="monotone" dataKey="revenue" stroke="#2563EB" strokeWidth={2.5} fill="url(#revGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-soft">
          <h2 className="text-sm font-extrabold text-slate-900 dark:text-white mb-4">Sales by Category</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.categorySales} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis type="number" tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} />
                <YAxis type="category" dataKey="category" width={110} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(val: number) => formatINR(val)} />
                <Bar dataKey="revenue" fill="#F97316" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Orders */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-soft overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
          <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">Recent Orders</h2>
          <Link to="/admin/orders" className="inline-flex items-center gap-1 text-xs font-bold text-brand-600 hover:underline">
            Manage All <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="table-wrapper" role="region" aria-label="Recent orders" tabIndex={0}>
          <table className="w-full text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3 text-left font-bold">Order</th>
                <th className="px-5 py-3 text-left font-bold">Customer</th>
                <th className="px-5 py-3 text-left font-bold">Payment</th>
                <th className="px-5 py-3 text-left font-bold">Status</th>
                <th className="px-5 py-3 text-right font-bold">Total</th>
                <th className="px-5 py-3 text-right font-bold">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.recentOrders.map((o) => (
                <tr key={o.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="px-5 py-3 font-mono text-xs font-bold">{o.orderNumber}</td>
                  <td className="px-5 py-3 text-xs">{o.customerName}</td>
                  <td className="px-5 py-3 text-xs">{paymentMethodLabel(o.paymentMethod)}</td>
                  <td className="px-5 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${statusBadgeClass(o.status)}`}>
                      {o.status.replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right font-bold tabular-nums">{formatINR(o.totalAmount)}</td>
                  <td className="px-5 py-3 text-right text-xs text-slate-500">{formatDate(o.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
