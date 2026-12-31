<div align="center">

# 🛒 ShopSphere — Smart E-Commerce & Order Management Platform

**A full-stack, production-style online shopping & order management platform inspired by Amazon & Flipkart.**

Built with **React 18 · TypeScript · Tailwind CSS · Java 21 · Spring Boot 3.3 · Spring Security (JWT) · Flyway · NeonDB PostgreSQL**

[![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Java](https://img.shields.io/badge/Java-21-ED8B00?style=flat-square&logo=openjdk&logoColor=white)](https://adoptium.net)
[![Spring Boot](https://img.shields.io/badge/Spring_Boot-3.3.5-6DB33F?style=flat-square&logo=springboot&logoColor=white)](https://spring.io/projects/spring-boot)
[![PostgreSQL](https://img.shields.io/badge/NeonDB-PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)](https://neon.tech)
[![Flyway](https://img.shields.io/badge/Flyway-Migrations-CC0200?style=flat-square&logo=flyway&logoColor=white)](https://flywaydb.org)
[![License: MIT](https://img.shields.io/badge/License-MIT-green?style=flat-square)](LICENSE)

</div>

---

## 📸 Screenshots & Visual Tour

### Storefront Hero Banner & Mega Navigation (Light Mode)
![ShopSphere Homepage Hero](docs/screenshots/01_homepage_hero.png)

### Storefront Dark Mode
![ShopSphere Dark Mode](docs/screenshots/08_dark_mode_home.png)

### Products Catalog (180+ Items & Smart Filters)
![Products Catalog](docs/screenshots/03_products_catalog.png)

### Product Detail Page (Gallery, Offers, PIN Code Check & Reviews)
![Product Detail Page](docs/screenshots/04_product_detail.png)

### Secure Checkout (Google Pay / UPI, Card Sandbox, Net Banking & COD)
![Checkout Page](docs/screenshots/05_checkout_gpay_cod.png)

### Order Tracking Timeline & Printable Invoice
![Order Tracking](docs/screenshots/06_order_tracking.png)

### Admin Executive Dashboard (KPIs, Revenue Trend & Category Sales)
![Admin Dashboard](docs/screenshots/07_admin_dashboard.png)

<details>
<summary><b>Click to view full scrolling homepage</b></summary>

![Full Scrolling Homepage](docs/screenshots/02_homepage_full.png)

</details>

---

## ✨ Key Features

### Customer Storefront
- **180 Authentic Products** across **10 curated departments** with **460 verified local WebP images** and **4 custom studio hero banners** — zero broken links.
- **Mega Navigation Bar** with live product search autocomplete, delivery PIN code selector, notifications bell, wishlist counter, slide-over cart drawer, and **Light / Dark theme toggle**.
- **Rich Home Experience:** auto-advancing hero carousel, trust strip, visual category grid, **Flash Deals** with live countdown timer, copyable coupon offers, category-tabbed featured items, split promo bento banners, and top-rated picks.
- **Smart Catalog Filtering:** filter by category, searchable brand, price presets & custom min/max range, customer rating, minimum discount, in-stock only, and flash deals, plus multi-mode sorting and pagination.
- **Product Detail Page:** interactive multi-image gallery, ShopSphere Assured badge, bank/coupon offers, stock availability bar, quantity stepper, **Add to Cart** & **Buy Now**, delivery PIN code ETA checker, tabbed highlights/specs/reviews, **verified-purchase review submission**, and related products.
- **Cart & Wishlist:** live quantity steppers, free-shipping progress bar, move to wishlist, server-side coupon validation, and itemized savings breakdown.

### Checkout, Payments & Orders
- **Google Pay / UPI** with quick handle chips (`@okaxis`, `@okicici`, `@oksbi`, `@okhdfcbank`)
- **Credit / Debit Card Sandbox** (client sends only `cardLast4` + `cardBrand`; raw card numbers and CVV are never transmitted or persisted)
- **Net Banking** (HDFC, ICICI, SBI, Axis, Kotak)
- **Cash on Delivery (COD)** (`COD_PENDING` → marked `PAID` on delivery)
- Optional **payment-decline simulation** toggle for testing error flows
- **Idempotent checkout** (`idempotencyKey`) prevents duplicate orders/charges on double submit
- **HMAC-SHA256 signed server-side webhook** (`POST /api/v1/payments/webhook`) verifies payment status
- **Order Tracking & Cancellation:** visual step tracker (`CONFIRMED → PACKED → SHIPPED → OUT FOR DELIVERY → DELIVERED`), immutable order-item & address snapshots, printable invoice, and eligible cancellation that **automatically restores stock** and marks paid orders `REFUNDED`

### Admin Console (`/admin`)
- **Executive Dashboard:** KPI cards + interactive **Recharts** Revenue Trend Area Chart & Sales by Category Bar Chart + Recent Orders
- **Product Management:** full CRUD over all 180+ products with **real multipart image upload** (`/api/v1/admin/uploads/image`) and soft-delete preserving order history
- **Category Management:** create & manage departments
- **Order Fulfillment:** status filtering & progression with status history notes
- **Payment Audit Ledger:** view UPI IDs, masked card last-4, payment refs & statuses
- **Customer Directory:** searchable user accounts
- **CSV Sales Report Export:** download `shopsphere-sales-report.csv`

---

## 🏗️ Architecture & Tech Stack

```text
React 18 + TypeScript + Tailwind CSS (Vite)
        │  REST / JSON + Bearer JWT
        ▼
Java 21 + Spring Boot 3.3 (Controller → Service → Repository)
  ├── Spring Security (BCrypt + HMAC-SHA256 JWT + RBAC)
  ├── Spring Data JPA / Hibernate (open-in-view: false)
  ├── Bean Validation + GlobalExceptionHandler
  ├── Flyway Migrations (V1 schema + V2 180-product seed)
  └── Springdoc OpenAPI / Swagger UI
        │  JDBC (SSL + prepareThreshold=0)
        ▼
NeonDB PostgreSQL (isolated schema: `shopsphere`, 16 tables)
```

### Project Structure

```text
shopsphere/
├── backend/                  # Java 21 + Spring Boot 3.3 + Maven
│   ├── pom.xml
│   └── src/
│       ├── main/java/com/shopsphere/
│       │   ├── config/       # Security, CORS, OpenAPI, DemoDataSeeder
│       │   ├── controller/   # Auth, Catalog, Cart/Wishlist, Account, Orders, Admin
│       │   ├── dto/          # Validated request/response record DTOs
│       │   ├── entity/       # 16 JPA entities
│       │   ├── exception/    # GlobalExceptionHandler & ApiException
│       │   ├── repository/   # Spring Data JPA + Specifications
│       │   ├── security/     # JwtService, JwtAuthFilter, UserPrincipal
│       │   └── service/      # Business logic & transactional workflows
│       ├── main/resources/
│       │   ├── application.yml
│       │   └── db/migration/ # V1__init_schema.sql, V2__seed_catalog.sql
│       └── test/java/com/shopsphere/ShopSphereIntegrationTest.java
├── frontend/                 # React 18 + Vite + TypeScript + Tailwind CSS
│   ├── public/images/
│   │   ├── banners/          # 4 custom studio hero banners
│   │   └── products/         # 460 verified local WebP product images
│   └── src/
│       ├── components/       # Navbar, HeroCarousel, ProductCard, CartDrawer, ConfirmDialog...
│       ├── context/          # AuthContext, CartContext, ThemeContext, ToastContext
│       ├── layouts/          # StoreLayout, AdminLayout
│       ├── pages/            # Storefront + Admin Console pages
│       ├── services/         # Centralized Axios API client
│       ├── types/            # TypeScript DTO interfaces
│       └── utils/            # INR formatter, status badges, error helpers
├── database/
│   ├── schema.sql
│   ├── seed_products.sql
│   └── DATABASE_SETUP.md
├── docs/
│   ├── API_DOCS.md
│   ├── QUICK_START_LAPTOP.md
│   ├── TEST_REPORT.md
│   └── screenshots/          # 8 verified app screenshots
├── tests/
│   └── verify_api.py         # Live API smoke test script
├── start-all.bat / .sh       # One-click full-stack launchers
├── start-backend.bat / .sh
├── start-frontend.bat / .sh
├── docker-compose.yml
├── .env.example              # Safe environment variable template
├── .gitignore
└── LICENSE
```

---

## 🗄️ Database Schema (`shopsphere` — 16 Tables)

All tables live inside an isolated PostgreSQL schema named **`shopsphere`** (`flyway.schemas: shopsphere`, `hibernate.default_schema: shopsphere`), so ShopSphere safely shares a NeonDB database without colliding with existing `public` tables.

| # | Table | Purpose |
| -: | :--- | :--- |
| 1 | `users` | Customer & Admin accounts (BCrypt password hashes) |
| 2 | `addresses` | Customer delivery addresses |
| 3 | `product_categories` | 10 retail departments |
| 4 | `products` | 180+ products (SKU, INR price, MRP, stock, highlights, specs, badges) |
| 5 | `product_images` | 460 product image gallery entries |
| 6 | `product_reviews` | Verified-purchase customer ratings & reviews |
| 7 | `carts` | Per-user shopping carts |
| 8 | `cart_items` | Cart items with unique `(cart_id, product_id)` constraint |
| 9 | `wishlists` | Per-user wishlists |
| 10 | `wishlist_items` | Saved wishlist entries |
| 11 | `coupons` | Promotional percentage/flat discount coupons |
| 12 | `orders` | Orders with idempotency key & immutable address snapshot |
| 13 | `order_items` | Order line items with immutable price/name/image snapshots |
| 14 | `payments` | Payment records (UPI ID, masked card last 4 only, COD, Net Banking) |
| 15 | `order_status_history` | Full audit trail of order status transitions |
| 16 | `notifications` | User order & promotional notifications |

See [database/DATABASE_SETUP.md](database/DATABASE_SETUP.md) for NeonDB and pgAdmin 4 connection instructions.

---

## 🚀 Quick Start (Local Setup)

### Prerequisites
- **Java 21+**
- **Apache Maven 3.9+**
- **Node.js 18+** & **npm**
- A **PostgreSQL** or **NeonDB** database

### 1. Clone & Configure Environment
```bash
git clone https://github.com/Hariharan1882/shopsphere-ecommerce.git
cd shopsphere-ecommerce
cp .env.example .env
```
Edit `.env` with your PostgreSQL / NeonDB credentials (`DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, and strong `JWT_SECRET` / `PAYMENT_WEBHOOK_SECRET`).

> **Note:** For NeonDB pooled URLs (`-pooler`), keep `prepareThreshold=0` in `DB_URL`. Never commit `.env` to Git (it is already in `.gitignore`).

### 2. Launch Both Servers

**One-click launcher:**
- **Windows:** Double-click `start-all.bat` (or run `.\start-all.bat`)
- **macOS / Linux:** Run `./start-all.sh`

**Or manually in two terminals:**
```bash
# Terminal 1 — Backend (auto-loads ../.env)
cd backend
mvn spring-boot:run
```
```bash
# Terminal 2 — Frontend
cd frontend
npm install
npm run dev
```

On first launch, Flyway automatically creates the `shopsphere` schema, runs all migrations, and seeds **10 categories, 180 products, 460 images, 5 coupons, demo accounts, sample orders, and reviews**.

### 3. Optional Docker Compose
```bash
docker compose up --build
```

### 4. Access URLs
| Service | URL |
| :--- | :--- |
| Storefront | `http://localhost:5173` |
| Admin Dashboard | `http://localhost:5173/admin` |
| Swagger / OpenAPI UI | `http://localhost:8080/swagger-ui.html` |
| Health Check | `http://localhost:8080/actuator/health` |

---

## 🔐 Demo Accounts & Coupons

> Seeded automatically when `SEED_DEMO_DATA=true` (demo sandbox only — disable or change passwords in production).

| Role | Email | Password |
| :--- | :--- | :--- |
| **Customer** | `customer@shopsphere.com` | `Shop@123` |
| **Admin** | `admin@shopsphere.com` | `Admin@123` |

Use the **Fill Customer** / **Fill Admin** buttons on `/login` for instant sign-in.

| Coupon Code | Benefit | Minimum Order |
| :--- | :--- | :--- |
| `WELCOME10` | Flat 10% off (up to ₹500) | ₹499 |
| `SPHERE200` | Flat ₹200 off | ₹1,499 |
| `FESTIVE20` | 20% off (up to ₹2,000) | ₹2,999 |
| `FREESHIP` | ₹99 instant delivery discount | ₹399 |
| `TECH500` | Flat ₹500 off | ₹9,999 |

---

## 🧪 Testing & Verification

### Automated Backend Integration Tests (JUnit 5 + Spring Boot MockMvc)
```bash
cd backend
mvn test
```
Latest result: **`Tests run: 4, Failures: 0, Errors: 0, Skipped: 0 — BUILD SUCCESS`**
- Auth protection (401 unauthenticated, 403 customer→admin, 409 duplicate registration)
- Cart stock overflow validation (400) & server-side pricing
- Idempotent GPay/UPI checkout & cancellation inventory restoration + refund status
- COD checkout & HMAC-SHA256 payment webhook signature verification
- Search/filter/sort query, Admin analytics dashboard, and CSV export

### Frontend Type-Check & Production Build
```bash
cd frontend
npx tsc --noEmit && npm run build
```
Latest result: **`0` TypeScript errors · `2,623` modules transformed cleanly**

### Live API Smoke Test
```bash
python3 tests/verify_api.py
```

See [docs/TEST_REPORT.md](docs/TEST_REPORT.md) and [docs/API_DOCS.md](docs/API_DOCS.md) for full details.

---

## 🛡️ Security Highlights
- **BCrypt** password hashing (cost factor 10)
- **Stateless JWT** (HMAC-SHA256) auth + role-based access control (`CUSTOMER` / `ADMIN`)
- **Zero raw card storage** — only masked `cardLast4` and `cardBrand` are accepted/persisted
- **HMAC-SHA256 webhook verification** prevents spoofed payment callbacks
- **Idempotency keys** prevent duplicate order charges
- **Transactional inventory updates** with automatic stock restoration on eligible cancellations
- **Strict multipart image upload validation** (MIME type, extension allowlist, path-traversal guard)
- **Environment-based secrets** — `.env` is gitignored and never committed

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).
