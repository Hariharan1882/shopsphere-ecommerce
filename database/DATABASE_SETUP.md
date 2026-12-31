# ShopSphere Database Setup Guide (NeonDB PostgreSQL)

## Schema Isolation Strategy
ShopSphere creates and uses its own dedicated PostgreSQL schema named **`shopsphere`** (`hibernate.default_schema: shopsphere` and Flyway `schemas: shopsphere`). This keeps all 16 ShopSphere tables cleanly isolated from any existing tables in `public`.

## Tables (16)
1. `shopsphere.users` — Customer & Admin accounts (BCrypt password hashes)
2. `shopsphere.addresses` — Saved delivery addresses
3. `shopsphere.product_categories` — 10 product departments
4. `shopsphere.products` — 180 products with SKU, pricing, MRP, stock, highlights, specs, badges
5. `shopsphere.product_images` — 460 verified local image entries
6. `shopsphere.product_reviews` — Verified-purchase customer reviews
7. `shopsphere.carts` — Per-user shopping carts
8. `shopsphere.cart_items` — Cart line items (unique per cart+product)
9. `shopsphere.wishlists` — Per-user wishlists
10. `shopsphere.wishlist_items` — Saved wishlist items
11. `shopsphere.coupons` — Promotional discount coupons
12. `shopsphere.orders` — Orders with idempotency key & immutable address snapshot
13. `shopsphere.order_items` — Order items with immutable price/name/image snapshots
14. `shopsphere.payments` — Payment records (UPI ID, masked card last 4 only, COD, NetBanking)
15. `shopsphere.order_status_history` — Audit trail of every order transition
16. `shopsphere.notifications` — Customer notifications

## Connecting with NeonDB (Spring Boot JDBC)
When using NeonDB's pooled endpoint (`-pooler`), append `prepareThreshold=0` for reliable compatibility with PgBouncer transaction pooling:

```text
DB_URL=jdbc:postgresql://<host>/neondb?sslmode=require&channel_binding=require&prepareThreshold=0
DB_USERNAME=<neon_owner>
DB_PASSWORD=<neon_password>
```

## Connecting with pgAdmin 4
1. Open pgAdmin → **Register → Server**.
2. **General** tab: Name = `ShopSphere NeonDB`.
3. **Connection** tab:
   - Host name/address: `<your-neon-host>`
   - Port: `5432`
   - Maintenance database: `neondb`
   - Username / Password: your NeonDB credentials
4. **Parameters** tab: Add `sslmode = require`.
5. Save & expand `Databases → neondb → Schemas → shopsphere → Tables`.

## Manual Migration (Optional)
Flyway runs `V1__init_schema.sql` and `V2__seed_catalog.sql` automatically when Spring Boot starts. If you wish to apply them manually using `psql`:

```bash
psql "$DATABASE_URL" -f database/schema.sql
psql "$DATABASE_URL" -f database/seed_products.sql
```

## Verification Query
```sql
SELECT 'categories' AS entity, COUNT(*) FROM shopsphere.product_categories
UNION ALL SELECT 'products', COUNT(*) FROM shopsphere.products
UNION ALL SELECT 'product_images', COUNT(*) FROM shopsphere.product_images
UNION ALL SELECT 'users', COUNT(*) FROM shopsphere.users
UNION ALL SELECT 'orders', COUNT(*) FROM shopsphere.orders;
```
