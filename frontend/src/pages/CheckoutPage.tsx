import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import {
  MapPin, Plus, CreditCard, Smartphone, Banknote, Building2,
  ShieldCheck, CheckCircle2, Lock, Tag,
} from 'lucide-react';
import { addressApi, cartApi, orderApi } from '../services/api';
import type { Address, ApplyCouponResponse, PaymentMethod } from '../types';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatINR, getErrorMessage } from '../utils/format';
import { EmptyState } from '../components/EmptyState';

interface AddressForm {
  label: string;
  recipientName: string;
  phone: string;
  line1: string;
  line2?: string;
  landmark?: string;
  city: string;
  state: string;
  postalCode: string;
}

export const CheckoutPage: React.FC = () => {
  const { cart, refreshCart, clearLocalCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);
  const [showAddAddr, setShowAddAddr] = useState(false);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('GPAY_UPI');
  const [upiId, setUpiId] = useState('priya@okaxis');
  const [cardDisplayNumber, setCardDisplayNumber] = useState('4242 4242 4242 4242');
  const [cardBrand, setCardBrand] = useState('VISA');
  const [bankName, setBankName] = useState('HDFC Bank');
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [notes, setNotes] = useState('');

  const [couponCode, setCouponCode] = useState(() => sessionStorage.getItem('ss_coupon') || '');
  const [appliedCoupon, setAppliedCoupon] = useState<ApplyCouponResponse | null>(null);
  const [placing, setPlacing] = useState(false);

  // Stable idempotency key per checkout session prevents accidental double submission
  const idempotencyKey = useMemo(() => `chk-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`, []);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<AddressForm>({
    defaultValues: { label: 'Home' },
  });

  useEffect(() => {
    refreshCart();
    addressApi.list().then((list) => {
      setAddresses(list);
      const def = list.find((a) => a.isDefault) || list[0];
      if (def) setSelectedAddressId(def.id);
      else setShowAddAddr(true);
    }).catch(() => {});
  }, [refreshCart]);

  useEffect(() => {
    if (couponCode && cart && cart.subtotal > 0 && !appliedCoupon) {
      cartApi.applyCoupon(couponCode).then(setAppliedCoupon).catch(() => {});
    }
  }, [couponCode, cart, appliedCoupon]);

  if (!cart || cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <EmptyState
          title="Nothing to checkout"
          description="Add products to your cart before proceeding to checkout."
          actionLabel="Browse Store"
          actionTo="/products"
        />
      </div>
    );
  }

  const onSaveAddress = async (data: AddressForm) => {
    try {
      const created = await addressApi.create({ ...data, country: 'India', isDefault: addresses.length === 0 });
      setAddresses((prev) => [created, ...prev]);
      setSelectedAddressId(created.id);
      setShowAddAddr(false);
      reset();
      showToast('Delivery address saved!', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const applyCoupon = async () => {
    if (!couponCode.trim()) return;
    try {
      const res = await cartApi.applyCoupon(couponCode.trim());
      setAppliedCoupon(res);
      sessionStorage.setItem('ss_coupon', res.code);
      showToast(`Applied ${res.code}! Saved ${formatINR(res.discountAmount)}`, 'success');
    } catch (err) {
      setAppliedCoupon(null);
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddressId) {
      showToast('Please select or add a delivery address', 'error');
      return;
    }
    if (paymentMethod === 'GPAY_UPI' && !/^[\w.-]{2,64}@[a-zA-Z]{2,32}$/.test(upiId.trim())) {
      showToast('Enter a valid UPI ID (e.g. name@okaxis)', 'error');
      return;
    }
    const digits = cardDisplayNumber.replace(/\D/g, '');
    if (paymentMethod === 'CARD' && digits.length < 4) {
      showToast('Enter a sandbox card number', 'error');
      return;
    }

    setPlacing(true);
    try {
      // Security: Never send raw card number or CVV to backend — only masked last 4 digits!
      const order = await orderApi.checkout({
        addressId: selectedAddressId,
        paymentMethod,
        idempotencyKey,
        couponCode: appliedCoupon?.code || undefined,
        upiId: paymentMethod === 'GPAY_UPI' ? upiId.trim() : undefined,
        cardLast4: paymentMethod === 'CARD' ? digits.slice(-4) : undefined,
        cardBrand: paymentMethod === 'CARD' ? cardBrand : undefined,
        bankName: paymentMethod === 'NET_BANKING' ? bankName : undefined,
        notes: notes.trim() || undefined,
        simulateFailure,
      });
      sessionStorage.removeItem('ss_coupon');
      clearLocalCart();
      showToast(
        order.paymentStatus === 'FAILED'
          ? 'Sandbox payment declined. Order recorded as Pending.'
          : `Order ${order.orderNumber} placed successfully!`,
        order.paymentStatus === 'FAILED' ? 'info' : 'success'
      );
      navigate(`/orders/${order.id}?placed=1`);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setPlacing(false);
    }
  };

  const discountAmt = appliedCoupon?.discountAmount || 0;
  const taxable = Math.max(0, cart.subtotal - discountAmt);
  const tax = Math.round(taxable * 0.05 * 100) / 100;
  const grandTotal = taxable + cart.shippingFee + tax;

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">Secure Checkout</h1>
          <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5 text-emerald-600" /> Authoritative server-side pricing · Idempotent submission protection
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          {/* STEP 1: DELIVERY ADDRESS */}
          <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-soft">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-extrabold flex items-center gap-2.5 text-slate-900 dark:text-white">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">1</span>
                Delivery Address
              </h2>
              <button
                type="button"
                onClick={() => setShowAddAddr((s) => !s)}
                className="inline-flex items-center gap-1 text-xs font-bold text-brand-600 dark:text-blue-400 hover:underline"
              >
                <Plus className="h-4 w-4" /> {showAddAddr ? 'Cancel' : 'Add New'}
              </button>
            </div>

            {addresses.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
                {addresses.map((a) => {
                  const selected = selectedAddressId === a.id;
                  return (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => setSelectedAddressId(a.id)}
                      className={`text-left rounded-2xl p-4 border-2 transition ${
                        selected
                          ? 'border-brand-600 bg-brand-50/50 dark:bg-brand-950/30'
                          : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-slate-700 dark:text-slate-300">
                          <MapPin className="h-3.5 w-3.5 text-brand-600" /> {a.label}
                        </span>
                        {selected && <CheckCircle2 className="h-4 w-4 text-brand-600" />}
                      </div>
                      <p className="mt-2 text-sm font-bold text-slate-900 dark:text-white">{a.recipientName}</p>
                      <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                        {a.line1}{a.line2 ? `, ${a.line2}` : ''}, {a.city}, {a.state} - {a.postalCode}
                      </p>
                      <p className="mt-1 text-xs font-medium text-slate-500">Phone: {a.phone}</p>
                    </button>
                  );
                })}
              </div>
            )}

            {showAddAddr && (
              <form onSubmit={handleSubmit(onSaveAddress)} className="rounded-2xl bg-slate-50 dark:bg-slate-800/40 p-5 border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="addr-label" className="block text-xs font-semibold mb-1">Label</label>
                    <select id="addr-label" {...register('label', { required: true })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm">
                      <option value="Home">Home</option>
                      <option value="Work">Work</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="addr-name" className="block text-xs font-semibold mb-1">Recipient Name *</label>
                    <input id="addr-name" autoComplete="name" {...register('recipientName', { required: 'Required' })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
                    {errors.recipientName && <span className="text-[11px] text-rose-500">{errors.recipientName.message}</span>}
                  </div>
                  <div>
                    <label htmlFor="addr-phone" className="block text-xs font-semibold mb-1">Phone Number *</label>
                    <input id="addr-phone" autoComplete="tel" {...register('phone', { required: 'Required' })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
                  </div>
                </div>
                <div>
                  <label htmlFor="addr-line1" className="block text-xs font-semibold mb-1">Street Address / Flat / Building *</label>
                  <input id="addr-line1" autoComplete="street-address" {...register('line1', { required: 'Required' })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="addr-city" className="block text-xs font-semibold mb-1">City *</label>
                    <input id="addr-city" autoComplete="address-level2" {...register('city', { required: 'Required' })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label htmlFor="addr-state" className="block text-xs font-semibold mb-1">State *</label>
                    <input id="addr-state" autoComplete="address-level1" {...register('state', { required: 'Required' })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label htmlFor="addr-pin" className="block text-xs font-semibold mb-1">PIN Code *</label>
                    <input id="addr-pin" autoComplete="postal-code" {...register('postalCode', { required: 'Required' })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
                  </div>
                </div>
                <button type="submit" className="rounded-xl bg-navy-800 hover:bg-brand-600 px-5 py-2.5 text-xs font-bold text-white transition">
                  Save &amp; Deliver Here
                </button>
              </form>
            )}
          </section>

          {/* STEP 2: PAYMENT METHOD */}
          <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-soft space-y-4">
            <h2 className="font-display text-lg font-extrabold flex items-center gap-2.5 text-slate-900 dark:text-white">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">2</span>
              Payment Options
            </h2>

            <div className="space-y-3">
              {/* Google Pay / UPI */}
              <div className={`rounded-2xl border-2 transition overflow-hidden ${paymentMethod === 'GPAY_UPI' ? 'border-brand-600 bg-blue-50/30 dark:bg-blue-950/20' : 'border-slate-200 dark:border-slate-800'}`}>
                <label className="flex items-center justify-between p-4 cursor-pointer">
                  <div className="flex items-center gap-3.5">
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === 'GPAY_UPI'}
                      onChange={() => setPaymentMethod('GPAY_UPI')}
                      className="h-4 w-4 accent-brand-600"
                    />
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-sm ring-1 ring-slate-200 text-brand-600">
                      <Smartphone className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-extrabold text-slate-900 dark:text-white">Google Pay / UPI</span>
                        <span className="rounded bg-emerald-100 dark:bg-emerald-950 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">INSTANT</span>
                      </div>
                      <p className="text-xs text-slate-500">Pay instantly via GPay, PhonePe, Paytm or any UPI ID</p>
                    </div>
                  </div>
                  <span className="font-display font-black text-base tracking-tight hidden sm:inline">
                    <span className="text-blue-600">G</span>
                    <span className="text-red-500">P</span>
                    <span className="text-amber-500">a</span>
                    <span className="text-emerald-600">y</span>
                  </span>
                </label>
                {paymentMethod === 'GPAY_UPI' && (
                  <div className="px-4 pb-4 pt-1 border-t border-slate-200/70 dark:border-slate-800 space-y-2.5">
                    <label htmlFor="upi-input" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">Enter your UPI ID</label>
                    <input
                      id="upi-input"
                      type="text"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      placeholder="yourname@okaxis"
                      className="w-full max-w-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm font-medium"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      {['@okaxis', '@okicici', '@oksbi', '@okhdfcbank'].map((h) => (
                        <button
                          key={h}
                          type="button"
                          onClick={() => setUpiId((upiId.split('@')[0] || 'shopper') + h)}
                          className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-300 hover:bg-brand-100 dark:hover:bg-brand-900/40"
                        >
                          {h}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Card Sandbox */}
              <div className={`rounded-2xl border-2 transition overflow-hidden ${paymentMethod === 'CARD' ? 'border-brand-600 bg-blue-50/30 dark:bg-blue-950/20' : 'border-slate-200 dark:border-slate-800'}`}>
                <label className="flex items-center gap-3.5 p-4 cursor-pointer">
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'CARD'}
                    onChange={() => setPaymentMethod('CARD')}
                    className="h-4 w-4 accent-brand-600"
                  />
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-sm ring-1 ring-slate-200 text-navy-800">
                    <CreditCard className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="text-sm font-extrabold text-slate-900 dark:text-white">Credit / Debit Card (Sandbox)</span>
                    <p className="text-xs text-slate-500">Tokenized locally — raw card numbers &amp; CVV are never sent or stored</p>
                  </div>
                </label>
                {paymentMethod === 'CARD' && (
                  <div className="px-4 pb-4 pt-2 border-t border-slate-200/70 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-lg">
                    <input
                      type="text"
                      value={cardDisplayNumber}
                      onChange={(e) => setCardDisplayNumber(e.target.value)}
                      placeholder="4242 4242 4242 4242"
                      className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm tabular-nums"
                    />
                    <select
                      value={cardBrand}
                      onChange={(e) => setCardBrand(e.target.value)}
                      className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                    >
                      <option value="VISA">VISA</option>
                      <option value="MASTERCARD">Mastercard</option>
                      <option value="RUPAY">RuPay</option>
                    </select>
                  </div>
                )}
              </div>

              {/* Net Banking */}
              <div className={`rounded-2xl border-2 transition overflow-hidden ${paymentMethod === 'NET_BANKING' ? 'border-brand-600 bg-blue-50/30 dark:bg-blue-950/20' : 'border-slate-200 dark:border-slate-800'}`}>
                <label className="flex items-center gap-3.5 p-4 cursor-pointer">
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'NET_BANKING'}
                    onChange={() => setPaymentMethod('NET_BANKING')}
                    className="h-4 w-4 accent-brand-600"
                  />
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-sm ring-1 ring-slate-200 text-sky-700">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="text-sm font-extrabold text-slate-900 dark:text-white">Net Banking</span>
                    <p className="text-xs text-slate-500">All major Indian banks supported</p>
                  </div>
                </label>
                {paymentMethod === 'NET_BANKING' && (
                  <div className="px-4 pb-4 pt-1 border-t border-slate-200/70 dark:border-slate-800">
                    <select
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                    >
                      <option>HDFC Bank</option>
                      <option>ICICI Bank</option>
                      <option>State Bank of India</option>
                      <option>Axis Bank</option>
                      <option>Kotak Mahindra Bank</option>
                    </select>
                  </div>
                )}
              </div>

              {/* Cash on Delivery */}
              <label className={`flex items-center gap-3.5 rounded-2xl border-2 p-4 cursor-pointer transition ${paymentMethod === 'COD' ? 'border-emerald-600 bg-emerald-50/40 dark:bg-emerald-950/20' : 'border-slate-200 dark:border-slate-800'}`}>
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'COD'}
                  onChange={() => setPaymentMethod('COD')}
                  className="h-4 w-4 accent-emerald-600"
                />
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-sm ring-1 ring-slate-200 text-emerald-600">
                  <Banknote className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-sm font-extrabold text-slate-900 dark:text-white">Cash on Delivery (COD)</span>
                  <p className="text-xs text-slate-500">Pay via cash or UPI QR at your doorstep when delivered</p>
                </div>
              </label>
            </div>

            {paymentMethod !== 'COD' && (
              <label className="flex items-center gap-2 text-xs text-slate-500 pt-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={simulateFailure}
                  onChange={(e) => setSimulateFailure(e.target.checked)}
                  className="rounded accent-rose-600"
                />
                Sandbox test toggle: simulate payment decline
              </label>
            )}

            <div className="pt-2">
              <label htmlFor="order-notes" className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Delivery instructions (optional)
              </label>
              <input
                id="order-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Leave with security guard / Call before arriving"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-sm"
              />
            </div>
          </section>
        </div>

        {/* Sticky Order Summary */}
        <aside className="lg:col-span-4 lg:sticky lg:top-[170px] space-y-4">
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-soft space-y-4">
            <h2 className="font-display text-base font-extrabold text-slate-900 dark:text-white">
              Order Summary ({cart.totalItems} items)
            </h2>
            <ul className="max-h-56 overflow-y-auto space-y-3 pr-1 divide-y divide-slate-100 dark:divide-slate-800">
              {cart.items.map((it) => (
                <li key={it.id} className="flex items-center gap-3 pt-2.5 first:pt-0">
                  <img src={it.primaryImage} alt={it.productName} className="h-12 w-12 rounded-lg bg-slate-50 dark:bg-slate-800 p-1 object-contain shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold">{it.productName}</p>
                    <p className="text-[11px] text-slate-500">Qty: {it.quantity}</p>
                  </div>
                  <span className="text-xs font-bold tabular-nums shrink-0">{formatINR(it.lineTotal)}</span>
                </li>
              ))}
            </ul>

            {/* Coupon */}
            <div className="flex gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="relative flex-1">
                <Tag className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  placeholder="Coupon code"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 pl-8 pr-3 py-2 text-xs font-mono font-bold uppercase"
                />
              </div>
              <button type="button" onClick={applyCoupon} className="rounded-xl bg-navy-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-brand-600">
                Apply
              </button>
            </div>

            <div className="space-y-2 text-sm pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex justify-between"><span className="text-slate-500">Subtotal</span><span className="tabular-nums font-medium">{formatINR(cart.subtotal)}</span></div>
              {appliedCoupon && (
                <div className="flex justify-between text-emerald-600"><span>Discount ({appliedCoupon.code})</span><span className="tabular-nums font-semibold">−{formatINR(discountAmt)}</span></div>
              )}
              <div className="flex justify-between"><span className="text-slate-500">Delivery</span><span className="tabular-nums font-semibold text-emerald-600">{cart.shippingFee === 0 ? 'FREE' : formatINR(cart.shippingFee)}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Tax (5%)</span><span className="tabular-nums font-medium">{formatINR(tax)}</span></div>
            </div>

            <div className="border-t border-dashed border-slate-300 dark:border-slate-700 pt-3 flex justify-between items-baseline">
              <span className="text-base font-extrabold">Payable Total</span>
              <span className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">{formatINR(grandTotal)}</span>
            </div>

            <button
              type="button"
              disabled={placing || !selectedAddressId}
              onClick={handlePlaceOrder}
              className="w-full rounded-xl bg-saffron-500 hover:bg-saffron-600 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-saffron-500/25 transition disabled:opacity-50"
            >
              {placing
                ? 'Processing Order...'
                : paymentMethod === 'GPAY_UPI'
                ? `Pay ${formatINR(grandTotal)} with GPay / UPI`
                : paymentMethod === 'COD'
                ? `Place COD Order (${formatINR(grandTotal)})`
                : `Pay ${formatINR(grandTotal)} & Place Order`}
            </button>
            <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
              <ShieldCheck className="h-4 w-4 text-emerald-600" /> Transactional stock lock &amp; verified sandbox
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
};
