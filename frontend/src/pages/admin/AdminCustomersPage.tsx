import React, { useEffect, useState } from 'react';
import { adminApi } from '../../services/api';
import type { PageResponse, User } from '../../types';
import { formatDate } from '../../utils/format';
import { Pagination } from '../../components/Pagination';

export const AdminCustomersPage: React.FC = () => {
  const [data, setData] = useState<PageResponse<User> | null>(null);
  const [q, setQ] = useState('');
  const [page, setPage] = useState(0);

  useEffect(() => {
    adminApi.customers(q || undefined, page, 20).then(setData).catch(() => {});
  }, [q, page]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">Customers &amp; Users</h1>
        <input
          value={q}
          onChange={(e) => { setQ(e.target.value); setPage(0); }}
          placeholder="Search name or email..."
          className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm w-64"
        />
      </div>

      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-soft overflow-hidden">
        <div className="table-wrapper" role="region" aria-label="Customers table" tabIndex={0}>
          <table className="w-full text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 text-left font-bold">Name</th>
                <th className="px-4 py-3 text-left font-bold">Email</th>
                <th className="px-4 py-3 text-left font-bold">Phone</th>
                <th className="px-4 py-3 text-left font-bold">Role</th>
                <th className="px-4 py-3 text-right font-bold">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {data?.content.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3 font-semibold text-xs">{u.fullName}</td>
                  <td className="px-4 py-3 text-xs text-slate-500">{u.email}</td>
                  <td className="px-4 py-3 text-xs text-slate-500">{u.phone || '—'}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${u.role === 'ADMIN' ? 'bg-saffron-100 text-saffron-700 dark:bg-saffron-950/60 dark:text-saffron-300' : 'bg-blue-50 text-brand-700 dark:bg-blue-950/60 dark:text-blue-300'}`}>
                      {u.role}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right text-xs text-slate-500">{formatDate(u.createdAt)}</td>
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
