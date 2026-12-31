import React, { useEffect, useState } from 'react';
import { MapPin, Trash2, Plus, User as UserIcon, KeyRound } from 'lucide-react';
import { addressApi, authApi } from '../services/api';
import type { Address } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../utils/format';

export const ProfilePage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [showAddrForm, setShowAddrForm] = useState(false);
  const [addrForm, setAddrForm] = useState({
    label: 'Home', recipientName: user?.fullName || '', phone: user?.phone || '',
    line1: '', line2: '', landmark: '', city: '', state: '', postalCode: '', country: 'India', isDefault: false,
  });

  useEffect(() => {
    addressApi.list().then(setAddresses).catch(() => {});
  }, []);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await authApi.updateProfile({ fullName, phone });
      await refreshUser();
      showToast('Profile updated!', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await authApi.changePassword(curPw, newPw);
      setCurPw('');
      setNewPw('');
      showToast('Password changed successfully!', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const addAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await addressApi.create(addrForm);
      setAddresses((prev) => [created, ...prev]);
      setShowAddrForm(false);
      showToast('Address added!', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const deleteAddress = async (id: number) => {
    await addressApi.remove(id);
    setAddresses((prev) => prev.filter((a) => a.id !== id));
    showToast('Address deleted', 'info');
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-6 space-y-6">
      <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">My Account</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Profile */}
        <form onSubmit={saveProfile} className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-soft space-y-4">
          <h2 className="text-base font-extrabold flex items-center gap-2"><UserIcon className="h-4 w-4 text-brand-600" /> Profile Information</h2>
          <div>
            <label htmlFor="prof-name" className="block text-xs font-semibold mb-1">Full Name</label>
            <input id="prof-name" value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Email</label>
            <input disabled value={user?.email || ''} className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/50 px-3 py-2 text-sm text-slate-500" />
          </div>
          <div>
            <label htmlFor="prof-phone" className="block text-xs font-semibold mb-1">Phone</label>
            <input id="prof-phone" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm" />
          </div>
          <button type="submit" className="rounded-xl bg-brand-600 hover:bg-brand-700 px-5 py-2.5 text-xs font-bold text-white">Save Profile</button>
        </form>

        {/* Password */}
        <form onSubmit={changePassword} className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-soft space-y-4">
          <h2 className="text-base font-extrabold flex items-center gap-2"><KeyRound className="h-4 w-4 text-saffron-500" /> Change Password</h2>
          <div>
            <label htmlFor="cur-pw" className="block text-xs font-semibold mb-1">Current Password</label>
            <input id="cur-pw" type="password" required value={curPw} onChange={(e) => setCurPw(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm" />
          </div>
          <div>
            <label htmlFor="new-pw" className="block text-xs font-semibold mb-1">New Password (min 6 chars)</label>
            <input id="new-pw" type="password" required minLength={6} value={newPw} onChange={(e) => setNewPw(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm" />
          </div>
          <button type="submit" className="rounded-xl bg-navy-800 hover:bg-brand-600 px-5 py-2.5 text-xs font-bold text-white">Update Password</button>
        </form>
      </div>

      {/* Saved Addresses */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-soft">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-extrabold flex items-center gap-2"><MapPin className="h-4 w-4 text-emerald-600" /> Saved Addresses</h2>
          <button type="button" onClick={() => setShowAddrForm(!showAddrForm)} className="inline-flex items-center gap-1 rounded-xl bg-brand-50 dark:bg-brand-950/50 px-3 py-1.5 text-xs font-bold text-brand-700 dark:text-blue-300">
            <Plus className="h-3.5 w-3.5" /> Add Address
          </button>
        </div>

        {showAddrForm && (
          <form onSubmit={addAddress} className="mb-5 grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-2xl bg-slate-50 dark:bg-slate-800/40 p-4 border border-slate-200 dark:border-slate-700">
            <input required placeholder="Label (Home/Work)" value={addrForm.label} onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs" />
            <input required placeholder="Recipient Name" value={addrForm.recipientName} onChange={(e) => setAddrForm({ ...addrForm, recipientName: e.target.value })} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs" />
            <input required placeholder="Phone" value={addrForm.phone} onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs" />
            <input required placeholder="Address Line 1" value={addrForm.line1} onChange={(e) => setAddrForm({ ...addrForm, line1: e.target.value })} className="sm:col-span-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs" />
            <input required placeholder="PIN Code" value={addrForm.postalCode} onChange={(e) => setAddrForm({ ...addrForm, postalCode: e.target.value })} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs" />
            <input required placeholder="City" value={addrForm.city} onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs" />
            <input required placeholder="State" value={addrForm.state} onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs" />
            <button type="submit" className="rounded-xl bg-brand-600 text-white text-xs font-bold py-2">Save Address</button>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {addresses.map((a) => (
            <div key={a.id} className="relative rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase text-brand-600">{a.label} {a.isDefault && '· DEFAULT'}</span>
                <button type="button" onClick={() => deleteAddress(a.id)} aria-label="Delete address" className="text-slate-400 hover:text-rose-500">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-1.5 text-sm font-bold">{a.recipientName}</p>
              <p className="text-xs text-slate-600 dark:text-slate-400">{a.line1}{a.line2 ? `, ${a.line2}` : ''}, {a.city}, {a.state} - {a.postalCode}</p>
              <p className="mt-1 text-xs text-slate-500">{a.phone}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
