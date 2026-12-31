import React, { useEffect, useState } from 'react';
import { adminApi } from '../../services/api';
import type { AdminPaymentRow, PageResponse } from '../../types';
import { formatDateTime, formatINR, paymentMethodLabel, statusBadgeClass } from '../../utils/format';
import { Pagination } from '../../components/Pagination';

export const AdminPaymentsPage: React.FC = () => {
  const [data, setData] = useState<PageResponse<AdminPaymentRow> | null>(null);
  const [page, setPage] = useState(0);

  useEffect(() => {
    adminApi.payments(page, 20).then(setData).catch(() => {});
  }, [page]);

  return (
    <div className="space-y-5">
      <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">Payment Ledger</h1>
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-soft overflow-hidden">
        <div className="table-wrapper" role="region" aria-label="Payments table" tabIndex={0}>
          <table className="w-full text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 text-left font-bold">Payment Ref</th>
                <th className="px-4 py-3 text-left font-bold">Order</th>
                <th className="px-4 py-3 text-left font-bold">Customer</th>
                <th className="px-4 py-3 text-left font-bold">Method / Details</th>
                <th className="px-4 py-3 text-left font-bold">Status</th>
                <th className="px-4 py-3 text-right font-bold">Amount</th>
                <th className="px-4 py-3 text-right font-bold">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {data?.content.map((pm) => (
                <tr key={pm.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3 font-mono text-xs font-bold">{pm.paymentRef}</td>
                  <td className="px-4 py-3 font-mono text-xs text-brand-600">{pm.orderNumber}</td>
                  <td className="px-4 py-3 text-xs">{pm.customerName}</td>
                  <td className="px-4 py-3 text-xs">
                    <p className="font-semibold">{paymentMethodLabel(pm.method)}</p>
                    <p className="text-[11px] text-slate-500">
                      {pm.upiId || (pm.maskedCardLast4 ? `${pm.cardBrand} •••• ${pm.maskedCardLast4}` : pm.provider)}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${statusBadgeClass(pm.status)}`}>
                      {pm.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-xs tabular-nums">{formatINR(pm.amount)}</td>
                  <td className="px-4 py-3 text-right text-xs text-slate-500">{formatDateTime(pm.createdAt)}</td>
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
