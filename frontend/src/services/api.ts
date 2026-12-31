import axios from 'axios';
import type {
  Address, AdminDashboard, AdminPaymentRow, ApplyCouponResponse, AuthResponse,
  Cart, Category, Coupon, NotificationItem, Order, PageResponse, Product, Review, User,
} from '../types';

const TOKEN_KEY = 'shopsphere_token';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api/v1',
  timeout: 20000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && localStorage.getItem(TOKEN_KEY)) {
      const path = window.location.pathname;
      if (!path.startsWith('/login') && !path.startsWith('/register')) {
        localStorage.removeItem(TOKEN_KEY);
        window.dispatchEvent(new CustomEvent('shopsphere:unauthorized'));
      }
    }
    return Promise.reject(err);
  }
);

export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t: string) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export const authApi = {
  login: (email: string, password: string) =>
    api.post<AuthResponse>('/auth/login', { email, password }).then((r) => r.data),
  register: (payload: { fullName: string; email: string; password: string; phone?: string }) =>
    api.post<AuthResponse>('/auth/register', payload).then((r) => r.data),
  me: () => api.get<User>('/auth/me').then((r) => r.data),
  updateProfile: (payload: { fullName: string; phone?: string; avatarUrl?: string }) =>
    api.put<User>('/auth/profile', payload).then((r) => r.data),
  changePassword: (currentPassword: string, newPassword: string) =>
    api.post('/auth/change-password', { currentPassword, newPassword }).then((r) => r.data),
};

export const catalogApi = {
  categories: () => api.get<Category[]>('/categories').then((r) => r.data),
  products: (params: Record<string, string | number | boolean | undefined>) =>
    api.get<PageResponse<Product>>('/products', { params }).then((r) => r.data),
  featured: () => api.get<Product[]>('/products/featured').then((r) => r.data),
  flashDeals: () => api.get<Product[]>('/products/flash-deals').then((r) => r.data),
  brands: () => api.get<string[]>('/products/brands').then((r) => r.data),
  productBySlug: (slug: string) => api.get<Product>(`/products/${slug}`).then((r) => r.data),
  related: (id: number) => api.get<Product[]>(`/products/${id}/related`).then((r) => r.data),
  reviews: (id: number) => api.get<Review[]>(`/products/${id}/reviews`).then((r) => r.data),
  addReview: (id: number, payload: { rating: number; title: string; comment: string }) =>
    api.post<Review>(`/products/${id}/reviews`, payload).then((r) => r.data),
  coupons: () => api.get<Coupon[]>('/coupons').then((r) => r.data),
};

export const cartApi = {
  get: () => api.get<Cart>('/cart').then((r) => r.data),
  add: (productId: number, quantity = 1) =>
    api.post<Cart>('/cart/items', { productId, quantity }).then((r) => r.data),
  updateQty: (itemId: number, quantity: number) =>
    api.patch<Cart>(`/cart/items/${itemId}`, { quantity }).then((r) => r.data),
  remove: (itemId: number) => api.delete<Cart>(`/cart/items/${itemId}`).then((r) => r.data),
  clear: () => api.delete<Cart>('/cart').then((r) => r.data),
  applyCoupon: (code: string) =>
    api.post<ApplyCouponResponse>('/cart/apply-coupon', { code }).then((r) => r.data),
};

export const wishlistApi = {
  list: () => api.get<Product[]>('/wishlist').then((r) => r.data),
  toggle: (productId: number) =>
    api.post<Product[]>(`/wishlist/${productId}/toggle`).then((r) => r.data),
  remove: (productId: number) => api.delete(`/wishlist/${productId}`),
};

export const addressApi = {
  list: () => api.get<Address[]>('/addresses').then((r) => r.data),
  create: (payload: Omit<Address, 'id'>) => api.post<Address>('/addresses', payload).then((r) => r.data),
  update: (id: number, payload: Omit<Address, 'id'>) =>
    api.put<Address>(`/addresses/${id}`, payload).then((r) => r.data),
  remove: (id: number) => api.delete(`/addresses/${id}`),
};

export const notificationApi = {
  list: () => api.get<NotificationItem[]>('/notifications').then((r) => r.data),
  unreadCount: () => api.get<{ count: number }>('/notifications/unread-count').then((r) => r.data.count),
  markRead: (id: number) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.post('/notifications/read-all'),
};

export const orderApi = {
  checkout: (payload: {
    addressId: number;
    paymentMethod: 'GPAY_UPI' | 'CARD' | 'COD' | 'NET_BANKING';
    idempotencyKey: string;
    couponCode?: string;
    upiId?: string;
    cardLast4?: string;
    cardBrand?: string;
    bankName?: string;
    notes?: string;
    simulateFailure?: boolean;
  }) => api.post<Order>('/orders/checkout', payload).then((r) => r.data),
  list: (page = 0, size = 10) =>
    api.get<PageResponse<Order>>('/orders', { params: { page, size } }).then((r) => r.data),
  detail: (id: number) => api.get<Order>(`/orders/${id}`).then((r) => r.data),
  cancel: (id: number, reason: string) =>
    api.post<Order>(`/orders/${id}/cancel`, { reason }).then((r) => r.data),
};

export const adminApi = {
  dashboard: () => api.get<AdminDashboard>('/admin/dashboard').then((r) => r.data),
  products: (params: Record<string, string | number | undefined>) =>
    api.get<PageResponse<Product>>('/admin/products', { params }).then((r) => r.data),
  createProduct: (payload: Record<string, unknown>) =>
    api.post<Product>('/admin/products', payload).then((r) => r.data),
  updateProduct: (id: number, payload: Record<string, unknown>) =>
    api.put<Product>(`/admin/products/${id}`, payload).then((r) => r.data),
  deleteProduct: (id: number) => api.delete(`/admin/products/${id}`),
  uploadImage: async (file: File): Promise<string> => {
    const fd = new FormData();
    fd.append('file', file);
    const res = await api.post<{ url: string }>('/admin/uploads/image', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.url;
  },
  categories: () => api.get<Category[]>('/admin/categories').then((r) => r.data),
  createCategory: (payload: Record<string, unknown>) =>
    api.post<Category>('/admin/categories', payload).then((r) => r.data),
  updateCategory: (id: number, payload: Record<string, unknown>) =>
    api.put<Category>(`/admin/categories/${id}`, payload).then((r) => r.data),
  deleteCategory: (id: number) => api.delete(`/admin/categories/${id}`),
  orders: (params: { status?: string; page?: number; size?: number }) =>
    api.get<PageResponse<Order>>('/admin/orders', { params }).then((r) => r.data),
  updateOrderStatus: (id: number, status: string, note: string) =>
    api.patch<Order>(`/admin/orders/${id}/status`, { status, note }).then((r) => r.data),
  payments: (page = 0, size = 20) =>
    api.get<PageResponse<AdminPaymentRow>>('/admin/payments', { params: { page, size } }).then((r) => r.data),
  customers: (q?: string, page = 0, size = 20) =>
    api.get<PageResponse<User>>('/admin/customers', { params: { q, page, size } }).then((r) => r.data),
  exportOrdersCsv: async () => {
    const res = await api.get<string>('/admin/reports/orders.csv', { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([res.data], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'shopsphere-sales-report.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  },
};
