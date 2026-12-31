export type UserRole = 'CUSTOMER' | 'ADMIN';
export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'PACKED' | 'SHIPPED' | 'OUT_FOR_DELIVERY' | 'DELIVERED' | 'CANCELLED';
export type PaymentMethod = 'GPAY_UPI' | 'CARD' | 'COD' | 'NET_BANKING';
export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED' | 'COD_PENDING';
export type PaymentTxnStatus = 'INITIATED' | 'PENDING' | 'SUCCEEDED' | 'FAILED' | 'REFUNDED';

export interface User {
  id: number;
  fullName: string;
  email: string;
  phone?: string;
  role: UserRole;
  avatarUrl?: string;
  active: boolean;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface Address {
  id: number;
  label: string;
  recipientName: string;
  phone: string;
  line1: string;
  line2?: string;
  landmark?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description?: string;
  iconName?: string;
  imageUrl?: string;
  displayOrder: number;
  active: boolean;
  productCount: number;
}

export interface ProductImage {
  id: number;
  imageUrl: string;
  altText?: string;
  isPrimary: boolean;
  sortOrder: number;
}

export interface Product {
  id: number;
  categoryId: number;
  categoryName: string;
  categorySlug: string;
  sku: string;
  name: string;
  slug: string;
  brand: string;
  shortDescription?: string;
  description: string;
  price: number;
  mrp: number;
  discountPercent: number;
  stockQuantity: number;
  availableStock: number;
  ratingAvg: number;
  reviewCount: number;
  badge?: string;
  highlights: string[];
  specs: Record<string, string>;
  warrantyInfo?: string;
  returnPolicy?: string;
  isFeatured: boolean;
  isFlashDeal: boolean;
  active: boolean;
  primaryImage?: string;
  images: ProductImage[];
  createdAt: string;
  updatedAt: string;
}

export interface Review {
  id: number;
  userId: number;
  userName: string;
  rating: number;
  title: string;
  comment: string;
  verifiedPurchase: boolean;
  createdAt: string;
}

export interface CartItem {
  id: number;
  productId: number;
  productName: string;
  productSlug: string;
  brand: string;
  primaryImage?: string;
  unitPrice: number;
  mrp: number;
  discountPercent: number;
  quantity: number;
  availableStock: number;
  lineTotal: number;
  lineSavings: number;
}

export interface Cart {
  id: number;
  items: CartItem[];
  totalItems: number;
  subtotal: number;
  totalMrp: number;
  totalSavings: number;
  shippingFee: number;
  estimatedTax: number;
  grandTotal: number;
}

export interface Coupon {
  id: number;
  code: string;
  description: string;
  discountType: 'PERCENT' | 'FLAT';
  discountValue: number;
  minOrderAmount: number;
  maxDiscount: number;
}

export interface ApplyCouponResponse {
  code: string;
  description: string;
  discountAmount: number;
  finalTotal: number;
}

export interface OrderItem {
  id: number;
  productId: number;
  productName: string;
  productSku: string;
  productImage?: string;
  quantity: number;
  unitPrice: number;
  mrp: number;
  lineTotal: number;
}

export interface PaymentRecord {
  id: number;
  paymentRef: string;
  provider: string;
  method: PaymentMethod;
  amount: number;
  currency: string;
  status: PaymentTxnStatus;
  upiId?: string;
  maskedCardLast4?: string;
  cardBrand?: string;
  bankName?: string;
  paidAt?: string;
  createdAt: string;
}

export interface OrderStatusHistory {
  id: number;
  status: string;
  note?: string;
  createdAt: string;
}

export interface Order {
  id: number;
  orderNumber: string;
  userId: number;
  customerName: string;
  customerEmail: string;
  address?: Address;
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  taxAmount: number;
  totalAmount: number;
  couponCode?: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  cancellable: boolean;
  estimatedDeliveryDate?: string;
  notes?: string;
  cancellationReason?: string;
  cancelledAt?: string;
  items: OrderItem[];
  statusHistory: OrderStatusHistory[];
  payments: PaymentRecord[];
  createdAt: string;
  updatedAt: string;
}

export interface NotificationItem {
  id: number;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  link?: string;
  createdAt: string;
}

export interface AdminDashboard {
  totalRevenue: number;
  totalOrders: number;
  pendingOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  totalProducts: number;
  lowStockProducts: number;
  totalCustomers: number;
  revenueTrend: { label: string; revenue: number; orders: number }[];
  categorySales: { category: string; revenue: number; unitsSold: number }[];
  recentOrders: Order[];
}

export interface AdminPaymentRow {
  id: number;
  orderId: number;
  orderNumber: string;
  customerName: string;
  paymentRef: string;
  provider: string;
  method: PaymentMethod;
  amount: number;
  status: PaymentTxnStatus;
  upiId?: string;
  maskedCardLast4?: string;
  cardBrand?: string;
  paidAt?: string;
  createdAt: string;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}
