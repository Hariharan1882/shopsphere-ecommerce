import React, { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft, CheckCircle2, Truck, Package, Home, XCircle, Printer, MapPin, CreditCard,
} from 'lucide-react';
import { orderApi } from '../services/api';
import type { Order } from '../types';
import { formatDate, formatDateTime, formatINR, getErrorMessage, paymentMethodLabel, statusBadgeClass } from '../utils/format';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useToast } from '../context/ToastContext';

const STEPS = [
  { key: 'CONFIRMED', label: 'Confirmed', icon: CheckCircle2 },
  { key: 'PACKED', label: 'Packed', icon: Package },
  { key: 'SHIPPED', label: 'Shipped', icon: Truck },
  { key: 'OUT_FOR_DELIVERY', label: 'Out for Delivery', icon: Truck },
  { key: 'DELIVERED', label: 'Delivered', icon: Home },
];

export const OrderDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [search] = useSearchParams();
  const justPlaced = search.get('placed') === '1';
  const { showToast } = useToast();

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState('Changed my mind');
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (!id) return;
    orderApi.detail(Number(id)).then(setOrder).finally(() => setLoading(false));
  }, [id]);

  const handleCancel = async () => {
    if (!order) return;
    setCancelling(true);
    try {
      const updated = await orderApi.cancel(order.id, reason);
      setOrder(updated);
      setCancelOpen(false);
      showToast('Order cancelled & inventory restored successfully', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setCancelling(false);
    }
  };

  if (loading) return <div className="mx-auto max-w-5xl px-4 py-12"><div className="h-96 rounded-3xl skeleton" /></div>;
  if (!order) return <div className="mx-auto max-w-xl px-4 py-20 text-center font-bold">Order not found.</div>;

  const currentIdx = STEPS.findIndex((s) => s.key === order.status);
  const isCancelled = order.status === 'CANCELLED';

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <Link to="/orders" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:text-brand-600">
          <ArrowLeft className="h-4 w-4" /> Back to Orders
        </Link>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-bold hover:bg-slate-50"
          >
            <Printer className="h-4 w-4" /> Print Invoice
          </button>
          {order.cancellable && (
            <button
              type="button"
              onClick={() => setCancelOpen(true)}
              className="rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 ring-1 ring-rose-200 dark:ring-rose-800 px-3.5 py-2 text-xs font-bold hover:bg-rose-100"
            >
              Cancel Order
            </button>
          )}
        </div>
      </div>

      {/* Placed celebration banner */}
      {justPlaced && !isCancelled && order.paymentStatus !== 'FAILED' && (
        <div className="rounded-3xl bg-gradient-to-r from-emerald-600 to-teal-600 p-6 text-white shadow-card flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <div>
              <h2 className="font-display text-xl font-extrabold">Thank you! Your order is confirmed.</h2>
              <p className="text-sm text-emerald-50">
                Order {order.orderNumber} · Estimated delivery by {formatDate(order.estimatedDeliveryDate)}
              </p>
            </div>
          </div>
          <Link to="/products" className="rounded-xl bg-white text-emerald-700 px-4 py-2 text-xs font-bold hover:bg-emerald-50 no-print">
            Continue Shopping
          </Link>
        </div>
      )}

      {/* Main Card */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8 shadow-soft space-y-8">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Order Reference</p>
            <h1 className="font-mono text-2xl font-extrabold text-slate-900 dark:text-white mt-0.5">{order.orderNumber}</h1>
            <p className="text-xs text-slate-500 mt-1">Placed on {formatDateTime(order.createdAt)}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-3 py-1 text-xs font-bold ${statusBadgeClass(order.paymentStatus)}`}>
              Payment: {order.paymentStatus.replace('_', ' ')}
            </span>
            <span className={`rounded-full px-3 py-1 text-xs font-bold ${statusBadgeClass(order.status)}`}>
              {order.status.replace(/_/g, ' ')}
            </span>
          </div>
        </div>

        {/* Visual Tracking Stepper */}
        <div>
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-500 mb-5">Order Tracking</h2>
          {isCancelled ? (
            <div className="flex items-center gap-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 p-4 text-rose-700 dark:text-rose-300 ring-1 ring-rose-200 dark:ring-rose-800">
              <XCircle className="h-6 w-6 shrink-0" />
              <div>
                <p className="text-sm font-bold">Order Cancelled</p>
                <p className="text-xs">{order.cancellationReason || 'Cancelled'} · Inventory restored automatically.</p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-5 gap-2 relative">
              <div className="absolute top-5 left-[10%] right-[10%] h-1 bg-slate-200 dark:bg-slate-800 rounded-full -z-0" />
              <div
                className="absolute top-5 left-[10%] h-1 bg-emerald-500 rounded-full -z-0 transition-all duration-500"
                style={{ width: `${Math.max(0, currentIdx) * 20}%` }}
              />
              {STEPS.map((st, idx) => {
                const done = idx <= currentIdx;
                return (
                  <div key={st.key} className="relative z-10 flex flex-col items-center text-center">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-full border-2 transition ${
                        done
                          ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm'
                          : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-400'
                      }`}
                    >
                      <st.icon className="h-4 w-4" />
                    </div>
                    <span className={`mt-2 text-[11px] font-bold ${done ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-400'}`}>
                      {st.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Items */}
        <div>
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-500 mb-3">Order Items</h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            {order.items.map((it) => (
              <div key={it.id} className="flex items-center gap-4 p-4">
                <img src={it.productImage || '/images/banners/electronics.jpg'} alt={it.productName} className="h-16 w-16 rounded-xl bg-slate-50 dark:bg-slate-800 p-1.5 object-contain shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-slate-900 dark:text-white">{it.productName}</p>
                  <p className="text-xs text-slate-500">SKU: {it.productSku} · Qty: {it.quantity} × {formatINR(it.unitPrice)}</p>
                </div>
                <span className="text-sm font-extrabold tabular-nums">{formatINR(it.lineTotal)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Address, Payment, Totals */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/40 p-4">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5 mb-2">
              <MapPin className="h-3.5 w-3.5 text-brand-600" /> Delivery Address
            </h3>
            {order.address ? (
              <div className="text-xs text-slate-700 dark:text-slate-300 space-y-0.5 leading-relaxed">
                <p className="font-bold text-slate-900 dark:text-white">{order.address.recipientName}</p>
                <p>{order.address.line1}{order.address.line2 ? `, ${order.address.line2}` : ''}</p>
                <p>{order.address.city}, {order.address.state} - {order.address.postalCode}</p>
                <p className="pt-1 font-medium">Phone: {order.address.phone}</p>
              </div>
            ) : <p className="text-xs text-slate-500">—</p>}
          </div>

          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/40 p-4">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5 mb-2">
              <CreditCard className="h-3.5 w-3.5 text-emerald-600" /> Payment Info
            </h3>
            <div className="text-xs text-slate-700 dark:text-slate-300 space-y-1">
              <p className="font-bold text-slate-900 dark:text-white">{paymentMethodLabel(order.paymentMethod)}</p>
              {order.payments[0] && (
                <>
                  <p className="font-mono text-[11px] text-slate-500">Ref: {order.payments[0].paymentRef}</p>
                  {order.payments[0].upiId && <p>UPI: {order.payments[0].upiId}</p>}
                  {order.payments[0].maskedCardLast4 && <p>Card: {order.payments[0].cardBrand} •••• {order.payments[0].maskedCardLast4}</p>}
                </>
              )}
            </div>
          </div>

          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/40 p-4 text-xs space-y-1.5">
            <h3 className="font-extrabold uppercase tracking-wider text-slate-500 mb-2">Bill Summary</h3>
            <div className="flex justify-between"><span>Subtotal</span><span className="tabular-nums font-medium">{formatINR(order.subtotal)}</span></div>
            {order.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-600"><span>Coupon Discount</span><span className="tabular-nums">−{formatINR(order.discountAmount)}</span></div>
            )}
            <div className="flex justify-between"><span>Shipping</span><span className="tabular-nums">{order.shippingFee === 0 ? 'FREE' : formatINR(order.shippingFee)}</span></div>
            <div className="flex justify-between"><span>Tax</span><span className="tabular-nums">{formatINR(order.taxAmount)}</span></div>
            <div className="flex justify-between border-t border-slate-200 dark:border-slate-700 pt-2 text-sm font-extrabold text-slate-900 dark:text-white">
              <span>Total</span><span className="tabular-nums">{formatINR(order.totalAmount)}</span>
            </div>
          </div>
        </div>

        {/* Status History Timeline */}
        <div>
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-500 mb-3">Activity Timeline</h2>
          <ul className="space-y-3 border-l-2 border-slate-200 dark:border-slate-800 pl-4 ml-2">
            {order.statusHistory.map((h) => (
              <li key={h.id} className="relative text-xs">
                <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-brand-600 ring-4 ring-white dark:ring-slate-900" />
                <p className="font-bold text-slate-900 dark:text-white">{h.status.replace(/_/g, ' ')}</p>
                <p className="text-slate-600 dark:text-slate-400">{h.note}</p>
                <p className="text-[10px] text-slate-400 mt-0.5">{formatDateTime(h.createdAt)}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <ConfirmDialog
        open={cancelOpen}
        title="Cancel this order?"
        description="Stock for all items in this order will be restored immediately. Paid online orders will be marked for refund."
        confirmLabel="Yes, Cancel Order"
        loading={cancelling}
        onConfirm={handleCancel}
        onClose={() => setCancelOpen(false)}
      >
        <label htmlFor="cancel-reason" className="block text-xs font-semibold mb-1.5">Reason for cancellation</label>
        <select
          id="cancel-reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
        >
          <option>Changed my mind</option>
          <option>Ordered wrong product or size</option>
          <option>Found a better price elsewhere</option>
          <option>Delivery date is too late</option>
        </select>
      </ConfirmDialog>
    </div>
  );
};
