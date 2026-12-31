# ShopSphere REST API Reference

Interactive Swagger UI is available at: **`http://localhost:8080/swagger-ui.html`**
OpenAPI JSON spec: **`http://localhost:8080/v3/api-docs`**

All endpoints are prefixed with `/api/v1`. Protected routes require `Authorization: Bearer <jwt_token>`.

## Authentication
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| POST | `/auth/register` | Public | Register a new customer account |
| POST | `/auth/login` | Public | Authenticate & receive JWT + user profile |
| GET | `/auth/me` | User | Get current authenticated profile |
| PUT | `/auth/profile` | User | Update name, phone, avatar URL |
| POST | `/auth/change-password` | User | Change password with current password check |

## Catalog (Public)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| GET | `/categories` | List all active categories with product counts |
| GET | `/products` | Paginated search & filters (`q`, `category`, `brand`, `minPrice`, `maxPrice`, `minRating`, `minDiscount`, `inStock`, `featured`, `flashDeal`, `sortBy`, `page`, `size`) |
| GET | `/products/featured` | Top featured products |
| GET | `/products/flash-deals` | Active flash deals |
| GET | `/products/brands` | Distinct active brands list |
| GET | `/products/{slug}` | Product detail with gallery, specs, highlights |
| GET | `/products/{id}/related` | Related products in same category |
| GET | `/products/{id}/reviews` | Product reviews |
| POST | `/products/{id}/reviews` | Add review (Auth required) |
| GET | `/coupons` | Active promotional coupons |

## Cart, Wishlist, Addresses & Notifications (Auth)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| GET | `/cart` | Get cart with server-computed subtotal, savings, shipping & tax |
| POST | `/cart/items` | Add item to cart (validates stock) |
| PATCH | `/cart/items/{itemId}` | Update item quantity |
| DELETE | `/cart/items/{itemId}` | Remove cart item |
| DELETE | `/cart` | Clear cart |
| POST | `/cart/apply-coupon` | Validate coupon & compute discount |
| GET | `/wishlist` | List wishlist products |
| POST | `/wishlist/{productId}/toggle` | Add/remove product in wishlist |
| GET/POST/PUT/DELETE | `/addresses[/{id}]` | Customer delivery address CRUD |
| GET | `/notifications` | User notifications |
| POST | `/notifications/read-all` | Mark all read |

## Orders & Payments
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| POST | `/orders/checkout` | User | Transactional idempotent checkout (`GPAY_UPI`, `CARD`, `NET_BANKING`, `COD`) |
| GET | `/orders` | User | Paginated order history |
| GET | `/orders/{id}` | User | Detailed order, tracking timeline & payment record |
| POST | `/orders/{id}/cancel` | User | Cancel eligible order & restore stock |
| POST | `/payments/webhook` | HMAC-Signed | Trusted server-side payment status callback |

## Admin (`ROLE_ADMIN`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| GET | `/admin/dashboard` | KPIs, revenue trend, category sales, recent orders |
| GET/POST/PUT/DELETE | `/admin/products[/{id}]` | Product CRUD (soft delete preserves order history) |
| POST | `/admin/uploads/image` | Multipart product image upload (JPG/PNG/WebP/GIF) |
| GET/POST/PUT/DELETE | `/admin/categories[/{id}]` | Category CRUD |
| GET | `/admin/orders` | All orders with optional status filter |
| PATCH | `/admin/orders/{id}/status` | Progress order status / mark COD paid on delivery |
| GET | `/admin/payments` | Payment transaction audit ledger |
| GET | `/admin/customers` | Searchable customer directory |
| GET | `/admin/reports/orders.csv` | Download sales report as CSV |
