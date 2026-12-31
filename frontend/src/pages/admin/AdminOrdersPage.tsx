import React, { useEffect, useState } from 'react';
import { adminApi } from '../../services/api';
import type { Order, PageResponse } from '../../types';
import { formatDate, formatINR, getErrorMessage, paymentMethodLabel, statusBadgeClass } from '../../utils/format';
import { Pagination } from '../../components/Pagination';
import { useToast } from '../../context/ToastContext';

const STATUSES = ['', 'PENDING', 'CONFIRMED', 'PACKED', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'];

export const AdminOrdersPage: React.FC = () => {
  const { showToast } = useToast();
  const [data, setData] = useState<PageResponse<Order> | null>(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(0);

  const load = () => {
    adminApi.orders({ status: statusFilter || undefined, page, size: 15 }).then(setData).catch(() => {});
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, page]);

  const changeStatus = async (orderId: number, status: string) => {
    try {
      await adminApi.updateOrderStatus(orderId, status, `Updated via Admin Console to ${status}`);
      showToast(`Order updated to ${status}`, 'success');
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">Order Management</h1>
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(0); }}
          className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-bold"
        >
          {STATUSES.map((s) => <option key={s} value={s}>{s || 'All Statuses'}</option>)}
        </select>
      </div>

      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-soft overflow-hidden">
        <div className="table-wrapper" role="region" aria-label="Orders table" tabIndex={0}>
          <table className="w-full text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 text-left font-bold">Order</th>
                <th className="px-4 py-3 text-left font-bold">Customer</th>
                <th className="px-4 py-3 text-left font-bold">Method</th>
                <th className="px-4 py-3 text-left font-bold">Payment</th>
                <th className="px-4 py-3 text-right font-bold">Total</th>
                <th className="px-4 py-3 text-left font-bold">Status</th>
                <th className="px-4 py-3 text-right font-bold">Update</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {data?.content.map((o) => (
                <tr key={o.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3">
                    <p className="font-mono text-xs font-bold">{o.orderNumber}</p>
                    <p className="text-[11px] text-slate-500">{formatDate(o.createdAt)}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-xs font-semibold">{o.customerName}</p>
                    <p className="text-[11px] text-slate-500">{o.customerEmail}</p>
                  </td>
                  <td className="px-4 py-3 text-xs">{paymentMethodLabel(o.paymentMethod)}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${statusBadgeClass(o.paymentStatus)}`}>
                      {o.paymentStatus.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-xs tabular-nums">{formatINR(o.totalAmount)}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${statusBadgeClass(o.status)}`}>
                      {o.status.replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <select
                      disabled={o.status === 'CANCELLED'}
                      value={o.status}
                      onChange={(e) => changeStatus(o.id, e.target.value)}
                      className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1 text-xs font-semibold disabled:opacity-50"
                    >
                      {STATUSES.filter(Boolean).map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {data && <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />}
    </div>
  );
};
