import React, { useEffect, useState } from 'react';
import { Plus, Search, Pencil, Trash2, Upload, X } from 'lucide-react';
import { adminApi, catalogApi } from '../../services/api';
import type { Category, PageResponse, Product } from '../../types';
import { formatINR, getErrorMessage } from '../../utils/format';
import { Pagination } from '../../components/Pagination';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { useToast } from '../../context/ToastContext';

interface ProductFormState {
  categoryId: number;
  sku: string;
  name: string;
  brand: string;
  shortDescription: string;
  description: string;
  price: number;
  mrp: number;
  stockQuantity: number;
  badge: string;
  isFeatured: boolean;
  isFlashDeal: boolean;
  active: boolean;
  imageUrl: string;
}

const emptyForm = (catId: number): ProductFormState => ({
  categoryId: catId, sku: '', name: '', brand: '', shortDescription: '',
  description: '', price: 999, mrp: 1499, stockQuantity: 25, badge: '',
  isFeatured: false, isFlashDeal: false, active: true, imageUrl: '/images/products/p-1.webp',
});

export const AdminProductsPage: React.FC = () => {
  const { showToast } = useToast();
  const [data, setData] = useState<PageResponse<Product> | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [q, setQ] = useState('');
  const [page, setPage] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<ProductFormState>(emptyForm(1));
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  const load = () => {
    adminApi.products({ q: q || undefined, page, size: 15 }).then(setData).catch(() => {});
  };

  useEffect(() => {
    catalogApi.categories().then((cats) => {
      setCategories(cats);
      if (cats[0]) setForm((f) => ({ ...f, categoryId: cats[0].id }));
    }).catch(() => {});
  }, []);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm(categories[0]?.id || 1));
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditingId(p.id);
    setForm({
      categoryId: p.categoryId, sku: p.sku, name: p.name, brand: p.brand,
      shortDescription: p.shortDescription || '', description: p.description,
      price: p.price, mrp: p.mrp, stockQuantity: p.stockQuantity,
      badge: p.badge || '', isFeatured: p.isFeatured, isFlashDeal: p.isFlashDeal,
      active: p.active, imageUrl: p.primaryImage || '',
    });
    setModalOpen(true);
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await adminApi.uploadImage(file);
      setForm((f) => ({ ...f, imageUrl: url }));
      showToast('Image uploaded successfully!', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        badge: form.badge || null,
        imageUrls: form.imageUrl ? [form.imageUrl] : [],
      };
      if (editingId) {
        await adminApi.updateProduct(editingId, payload);
        showToast('Product updated!', 'success');
      } else {
        await adminApi.createProduct(payload);
        showToast('Product created!', 'success');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await adminApi.deleteProduct(deleteTarget.id);
      showToast('Product archived', 'info');
      setDeleteTarget(null);
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">Products Catalog</h1>
          <p className="text-xs text-slate-500 tabular-nums">{data?.totalElements || 0} products in NeonDB</p>
        </div>
        <button onClick={openCreate} className="inline-flex items-center gap-2 rounded-xl bg-brand-600 hover:bg-brand-700 px-4 py-2.5 text-xs font-bold text-white shadow-sm">
          <Plus className="h-4 w-4" /> Add Product
        </button>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); setPage(0); load(); }} className="flex gap-2 max-w-md">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by title, brand or SKU..."
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 py-2 text-sm"
          />
        </div>
        <button type="submit" className="rounded-xl bg-navy-800 px-4 py-2 text-xs font-bold text-white">Search</button>
      </form>

      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-soft overflow-hidden">
        <div className="table-wrapper" role="region" aria-label="Products table" tabIndex={0}>
          <table className="w-full text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 text-left font-bold">Product</th>
                <th className="px-4 py-3 text-left font-bold">SKU</th>
                <th className="px-4 py-3 text-left font-bold">Category</th>
                <th className="px-4 py-3 text-right font-bold">Price</th>
                <th className="px-4 py-3 text-right font-bold">Stock</th>
                <th className="px-4 py-3 text-center font-bold">Status</th>
                <th className="px-4 py-3 text-right font-bold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {data?.content.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <img src={p.primaryImage} alt={p.name} className="h-10 w-10 rounded-lg bg-slate-100 dark:bg-slate-800 p-1 object-contain shrink-0" />
                      <div className="min-w-0">
                        <p className="font-semibold text-xs text-slate-900 dark:text-white truncate max-w-[240px]">{p.name}</p>
                        <p className="text-[11px] text-slate-500">{p.brand}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-500">{p.sku}</td>
                  <td className="px-4 py-3 text-xs">{p.categoryName}</td>
                  <td className="px-4 py-3 text-right font-bold text-xs tabular-nums">{formatINR(p.price)}</td>
                  <td className="px-4 py-3 text-right text-xs font-semibold tabular-nums">
                    <span className={p.stockQuantity <= 12 ? 'text-amber-600' : 'text-emerald-600'}>{p.stockQuantity}</span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${p.active ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300' : 'bg-slate-100 text-slate-500'}`}>
                      {p.active ? 'ACTIVE' : 'HIDDEN'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button onClick={() => openEdit(p)} aria-label="Edit product" className="rounded-lg p-1.5 text-slate-500 hover:bg-blue-50 hover:text-brand-600">
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button onClick={() => setDeleteTarget(p)} aria-label="Archive product" className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {data && <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />}

      {/* Create/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <form onSubmit={handleSave} className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white dark:bg-slate-900 p-6 shadow-elevated space-y-4">
            <button type="button" onClick={() => setModalOpen(false)} className="absolute right-4 top-4 text-slate-400 hover:text-slate-600"><X className="h-5 w-5" /></button>
            <h2 className="font-display text-lg font-extrabold">{editingId ? 'Edit Product' : 'Add New Product'}</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Product Name *</label>
                <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Brand *</label>
                <input required value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">SKU *</label>
                <input required value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-mono" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Category *</label>
                <select value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: Number(e.target.value) })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm">
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Selling Price (₹) *</label>
                <input type="number" required min="1" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">MRP (₹) *</label>
                <input type="number" required min="1" step="0.01" value={form.mrp} onChange={(e) => setForm({ ...form, mrp: Number(e.target.value) })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Stock Quantity *</label>
                <input type="number" required min="0" value={form.stockQuantity} onChange={(e) => setForm({ ...form, stockQuantity: Number(e.target.value) })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Badge</label>
                <input value={form.badge} onChange={(e) => setForm({ ...form, badge: e.target.value })} placeholder="BESTSELLER / FLASH DEAL" className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Description *</label>
              <textarea required rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm" />
            </div>

            {/* Image Upload */}
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/40 p-4 flex flex-wrap items-center gap-4 border border-slate-200 dark:border-slate-700">
              {form.imageUrl && <img src={form.imageUrl} alt="Preview" className="h-16 w-16 rounded-xl object-contain bg-white p-1" />}
              <div className="flex-1 min-w-[200px] space-y-2">
                <input value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} placeholder="Image URL" className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs" />
                <label className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-brand-600 px-3 py-1.5 text-xs font-bold text-white cursor-pointer hover:opacity-90">
                  <Upload className="h-3.5 w-3.5" /> {uploading ? 'Uploading...' : 'Upload Image File'}
                  <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
                </label>
              </div>
            </div>

            <div className="flex flex-wrap gap-5 text-xs font-semibold">
              <label className="flex items-center gap-2"><input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} /> Featured</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={form.isFlashDeal} onChange={(e) => setForm({ ...form, isFlashDeal: e.target.checked })} /> Flash Deal</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} /> Active</label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100">Cancel</button>
              <button type="submit" disabled={saving} className="rounded-xl bg-brand-600 hover:bg-brand-700 px-5 py-2 text-xs font-bold text-white">{saving ? 'Saving...' : 'Save Product'}</button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Archive this product?"
        description={`"${deleteTarget?.name}" will be hidden from the storefront while preserving historical order records.`}
        confirmLabel="Archive Product"
        onConfirm={confirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
};
