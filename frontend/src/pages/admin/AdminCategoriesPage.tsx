import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { adminApi } from '../../services/api';
import type { Category } from '../../types';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../utils/format';

export const AdminCategoriesPage: React.FC = () => {
  const { showToast } = useToast();
  const [cats, setCats] = useState<Category[]>([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [iconName, setIconName] = useState('Package');

  const load = () => adminApi.categories().then(setCats).catch(() => {});
  useEffect(() => { load(); }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminApi.createCategory({ name, description, iconName, displayOrder: cats.length + 1, active: true });
      setName('');
      setDescription('');
      showToast('Category created!', 'success');
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const remove = async (id: number) => {
    try {
      await adminApi.deleteCategory(id);
      showToast('Category deleted', 'info');
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">Categories</h1>
      <form onSubmit={add} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-soft grid grid-cols-1 sm:grid-cols-4 gap-3">
        <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Category Name" className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm" />
        <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description" className="sm:col-span-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm" />
        <button type="submit" className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 px-4 py-2 text-xs font-bold text-white">
          <Plus className="h-4 w-4" /> Add Category
        </button>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cats.map((c) => (
          <div key={c.id} className="flex items-center justify-between rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-soft">
            <div className="flex items-center gap-3 min-w-0">
              <img src={c.imageUrl || '/images/banners/electronics.jpg'} alt={c.name} className="h-12 w-12 rounded-xl bg-slate-50 dark:bg-slate-800 p-1 object-contain shrink-0" />
              <div className="min-w-0">
                <p className="font-bold text-sm truncate">{c.name}</p>
                <p className="text-xs text-slate-500">{c.productCount} products · /{c.slug}</p>
              </div>
            </div>
            <button onClick={() => remove(c.id)} aria-label="Delete category" className="p-2 text-slate-400 hover:text-rose-600">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
