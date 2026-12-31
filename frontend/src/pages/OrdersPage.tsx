import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, ChevronRight } from 'lucide-react';
import { orderApi } from '../services/api';
import type { Order, PageResponse } from '../types';
import { formatDate, formatINR, paymentMethodLabel, statusBadgeClass } from '../utils/format';
import { EmptyState } from '../components/EmptyState';
import { Pagination } from '../components/Pagination';

export const OrdersPage: React.FC = () => {
  const [data, setData] = useState<PageResponse<Order> | null>(null);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    orderApi.list(page, 10).then(setData).finally(() => setLoading(false));
  }, [page]);

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-6">
      <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mb-6">
        My Orders
      </h1>
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => <div key={i} className="h-32 rounded-2xl skeleton" />)}
        </div>
      ) : !data || data.content.length === 0 ? (
        <EmptyState
          icon={<Package className="h-7 w-7" />}
          title="You haven't placed any orders yet"
          description="Once you place an order, you can track delivery milestones and download invoices right here."
          actionLabel="Start Shopping"
          actionTo="/products"
        />
      ) : (
        <div className="space-y-4">
          {data.content.map((order) => (
            <Link
              key={order.id}
              to={`/orders/${order.id}`}
              className="group block rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-soft hover:border-brand-400 transition"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs">
                  <span className="font-mono font-extrabold text-slate-900 dark:text-white">{order.orderNumber}</span>
                  <span className="text-slate-500">Placed {formatDate(order.createdAt)}</span>
                  <span className="text-slate-500">{paymentMethodLabel(order.paymentMethod)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${statusBadgeClass(order.paymentStatus)}`}>
                    {order.paymentStatus.replace('_', ' ')}
                  </span>
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${statusBadgeClass(order.status)}`}>
                    {order.status.replace(/_/g, ' ')}
                  </span>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 overflow-hidden">
                  {order.items.slice(0, 3).map((it) => (
                    <img
                      key={it.id}
                      src={it.productImage || '/images/banners/electronics.jpg'}
                      alt={it.productName}
                      className="h-14 w-14 rounded-xl bg-slate-50 dark:bg-slate-800 p-1 object-contain border border-slate-200 dark:border-slate-700 shrink-0"
                    />
                  ))}
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {order.items[0]?.productName}
                      {order.items.length > 1 ? ` + ${order.items.length - 1} more` : ''}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {order.items.reduce((a, b) => a + b.quantity, 0)} item(s) · Est. delivery {formatDate(order.estimatedDeliveryDate)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-lg font-extrabold text-slate-900 dark:text-white tabular-nums">
                    {formatINR(order.totalAmount)}
                  </span>
                  <ChevronRight className="h-5 w-5 text-slate-400 group-hover:translate-x-0.5 transition" />
                </div>
              </div>
            </Link>
          ))}
          <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />
        </div>
      )}
    </div>
  );
};
