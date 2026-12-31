import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../utils/format';

interface FormValues { fullName: string; email: string; phone?: string; password: string }

export const RegisterPage: React.FC = () => {
  const { register: registerUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<FormValues>();

  const onSubmit = async (vals: FormValues) => {
    setBusy(true);
    try {
      await registerUser(vals);
      showToast('Account created! Welcome to ShopSphere.', 'success');
      navigate('/');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 shadow-card">
        <div className="text-center mb-6">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-saffron-500 text-white shadow-md">
            <UserPlus className="h-5 w-5" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-extrabold text-slate-900 dark:text-white">Create your account</h1>
          <p className="mt-1 text-xs text-slate-500">Get flat 10% off your first order with code WELCOME10</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label htmlFor="reg-name" className="block text-xs font-bold mb-1.5">Full Name *</label>
            <input id="reg-name" autoComplete="name" {...register('fullName', { required: 'Name is required', minLength: 2 })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm" />
            {errors.fullName && <p className="mt-1 text-xs text-rose-500">Enter your full name</p>}
          </div>
          <div>
            <label htmlFor="reg-email" className="block text-xs font-bold mb-1.5">Email Address *</label>
            <input id="reg-email" type="email" autoComplete="email" {...register('email', { required: 'Email is required' })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm" />
            {errors.email && <p className="mt-1 text-xs text-rose-500">{errors.email.message}</p>}
          </div>
          <div>
            <label htmlFor="reg-phone" className="block text-xs font-bold mb-1.5">Phone Number</label>
            <input id="reg-phone" autoComplete="tel" {...register('phone')} placeholder="+91 98765 43210" className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm" />
          </div>
          <div>
            <label htmlFor="reg-pw" className="block text-xs font-bold mb-1.5">Password * (min 6 characters)</label>
            <input id="reg-pw" type="password" autoComplete="new-password" {...register('password', { required: true, minLength: 6 })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm" />
            {errors.password && <p className="mt-1 text-xs text-rose-500">Minimum 6 characters required</p>}
          </div>
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-xl bg-saffron-500 hover:bg-saffron-600 py-3 text-sm font-bold text-white shadow-md transition disabled:opacity-60"
          >
            {busy ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-600 dark:text-slate-400">
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-brand-600 dark:text-blue-400 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
};
