-- ShopSphere Database Schema (Isolated PostgreSQL schema: shopsphere)
-- Covers all core e-commerce, order management, payment sandbox, review, coupon & notification entities.

CREATE SCHEMA IF NOT EXISTS shopsphere;

-- 1. USERS
CREATE TABLE IF NOT EXISTS shopsphere.users (
    id              BIGSERIAL PRIMARY KEY,
    full_name       VARCHAR(120) NOT NULL,
    email           VARCHAR(180) NOT NULL UNIQUE,
    password_hash   VARCHAR(255) NOT NULL,
    phone           VARCHAR(25),
    role            VARCHAR(20)  NOT NULL DEFAULT 'CUSTOMER' CHECK (role IN ('CUSTOMER', 'ADMIN')),
    avatar_url      VARCHAR(500),
    active          BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_ss_users_email ON shopsphere.users(email);
CREATE INDEX IF NOT EXISTS idx_ss_users_role ON shopsphere.users(role);

-- 2. ADDRESSES
CREATE TABLE IF NOT EXISTS shopsphere.addresses (
    id              BIGSERIAL PRIMARY KEY,
    user_id         BIGINT       NOT NULL REFERENCES shopsphere.users(id) ON DELETE CASCADE,
    label           VARCHAR(40)  NOT NULL DEFAULT 'Home',
    recipient_name  VARCHAR(120) NOT NULL,
    phone           VARCHAR(25)  NOT NULL,
    line1           VARCHAR(255) NOT NULL,
    line2           VARCHAR(255),
    landmark        VARCHAR(160),
    city            VARCHAR(100) NOT NULL,
    state           VARCHAR(100) NOT NULL,
    postal_code     VARCHAR(20)  NOT NULL,
    country         VARCHAR(80)  NOT NULL DEFAULT 'India',
    is_default      BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_ss_addresses_user_id ON shopsphere.addresses(user_id);

-- 3. PRODUCT CATEGORIES
CREATE TABLE IF NOT EXISTS shopsphere.product_categories (
    id              BIGSERIAL PRIMARY KEY,
    name            VARCHAR(120) NOT NULL,
    slug            VARCHAR(140) NOT NULL UNIQUE,
    description     TEXT,
    icon_name       VARCHAR(60),
    image_url       VARCHAR(500),
    parent_id       BIGINT REFERENCES shopsphere.product_categories(id) ON DELETE SET NULL,
    display_order   INTEGER      NOT NULL DEFAULT 0,
    active          BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_ss_categories_slug ON shopsphere.product_categories(slug);
CREATE INDEX IF NOT EXISTS idx_ss_categories_order ON shopsphere.product_categories(display_order);

-- 4. PRODUCTS
CREATE TABLE IF NOT EXISTS shopsphere.products (
    id                 BIGSERIAL PRIMARY KEY,
    category_id        BIGINT         NOT NULL REFERENCES shopsphere.product_categories(id),
    sku                VARCHAR(80)    NOT NULL UNIQUE,
    name               VARCHAR(220)   NOT NULL,
    slug               VARCHAR(250)   NOT NULL UNIQUE,
    brand              VARCHAR(120)   NOT NULL,
    short_description  VARCHAR(400),
    description        TEXT           NOT NULL,
    price              NUMERIC(12,2)  NOT NULL CHECK (price >= 0),
    mrp                NUMERIC(12,2)  NOT NULL CHECK (mrp >= price),
    discount_percent   INTEGER        NOT NULL DEFAULT 0 CHECK (discount_percent BETWEEN 0 AND 95),
    stock_quantity     INTEGER        NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
    reserved_quantity  INTEGER        NOT NULL DEFAULT 0 CHECK (reserved_quantity >= 0),
    rating_avg         NUMERIC(3,2)   NOT NULL DEFAULT 4.20 CHECK (rating_avg BETWEEN 0 AND 5),
    review_count       INTEGER        NOT NULL DEFAULT 0,
    badge              VARCHAR(40),
    highlights         TEXT,
    specs              TEXT,
    warranty_info      VARCHAR(200),
    return_policy      VARCHAR(200),
    is_featured        BOOLEAN        NOT NULL DEFAULT FALSE,
    is_flash_deal      BOOLEAN        NOT NULL DEFAULT FALSE,
    active             BOOLEAN        NOT NULL DEFAULT TRUE,
    created_at         TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    updated_at         TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_ss_products_category ON shopsphere.products(category_id);
CREATE INDEX IF NOT EXISTS idx_ss_products_price ON shopsphere.products(price);
CREATE INDEX IF NOT EXISTS idx_ss_products_rating ON shopsphere.products(rating_avg DESC);
CREATE INDEX IF NOT EXISTS idx_ss_products_brand ON shopsphere.products(brand);
CREATE INDEX IF NOT EXISTS idx_ss_products_featured ON shopsphere.products(is_featured) WHERE is_featured = TRUE;
CREATE INDEX IF NOT EXISTS idx_ss_products_flash ON shopsphere.products(is_flash_deal) WHERE is_flash_deal = TRUE;
CREATE INDEX IF NOT EXISTS idx_ss_products_active ON shopsphere.products(active);

-- 5. PRODUCT IMAGES
CREATE TABLE IF NOT EXISTS shopsphere.product_images (
    id              BIGSERIAL PRIMARY KEY,
    product_id      BIGINT       NOT NULL REFERENCES shopsphere.products(id) ON DELETE CASCADE,
    image_url       VARCHAR(600) NOT NULL,
    alt_text        VARCHAR(260),
    is_primary      BOOLEAN      NOT NULL DEFAULT FALSE,
    sort_order      INTEGER      NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_ss_product_images_pid ON shopsphere.product_images(product_id);

-- 6. PRODUCT REVIEWS
CREATE TABLE IF NOT EXISTS shopsphere.product_reviews (
    id                 BIGSERIAL PRIMARY KEY,
    product_id         BIGINT       NOT NULL REFERENCES shopsphere.products(id) ON DELETE CASCADE,
    user_id            BIGINT       NOT NULL REFERENCES shopsphere.users(id) ON DELETE CASCADE,
    rating             INTEGER      NOT NULL CHECK (rating BETWEEN 1 AND 5),
    title              VARCHAR(160) NOT NULL,
    comment            TEXT         NOT NULL,
    verified_purchase  BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at         TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_ss_reviews_product ON shopsphere.product_reviews(product_id);

-- 7. CARTS
CREATE TABLE IF NOT EXISTS shopsphere.carts (
    id              BIGSERIAL PRIMARY KEY,
    user_id         BIGINT      NOT NULL UNIQUE REFERENCES shopsphere.users(id) ON DELETE CASCADE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. CART ITEMS
CREATE TABLE IF NOT EXISTS shopsphere.cart_items (
    id                   BIGSERIAL PRIMARY KEY,
    cart_id              BIGINT        NOT NULL REFERENCES shopsphere.carts(id) ON DELETE CASCADE,
    product_id           BIGINT        NOT NULL REFERENCES shopsphere.products(id) ON DELETE CASCADE,
    quantity             INTEGER       NOT NULL CHECK (quantity > 0),
    unit_price_snapshot  NUMERIC(12,2) NOT NULL,
    created_at           TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at           TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_ss_cart_product UNIQUE (cart_id, product_id)
);
CREATE INDEX IF NOT EXISTS idx_ss_cart_items_cart ON shopsphere.cart_items(cart_id);

-- 9. WISHLISTS
CREATE TABLE IF NOT EXISTS shopsphere.wishlists (
    id              BIGSERIAL PRIMARY KEY,
    user_id         BIGINT      NOT NULL UNIQUE REFERENCES shopsphere.users(id) ON DELETE CASCADE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. WISHLIST ITEMS
CREATE TABLE IF NOT EXISTS shopsphere.wishlist_items (
    id              BIGSERIAL PRIMARY KEY,
    wishlist_id     BIGINT      NOT NULL REFERENCES shopsphere.wishlists(id) ON DELETE CASCADE,
    product_id      BIGINT      NOT NULL REFERENCES shopsphere.products(id) ON DELETE CASCADE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_ss_wishlist_product UNIQUE (wishlist_id, product_id)
);
CREATE INDEX IF NOT EXISTS idx_ss_wishlist_items_wid ON shopsphere.wishlist_items(wishlist_id);

-- 11. COUPONS
CREATE TABLE IF NOT EXISTS shopsphere.coupons (
    id                BIGSERIAL PRIMARY KEY,
    code              VARCHAR(40)   NOT NULL UNIQUE,
    description       VARCHAR(240),
    discount_type     VARCHAR(20)   NOT NULL CHECK (discount_type IN ('PERCENT', 'FLAT')),
    discount_value    NUMERIC(12,2) NOT NULL CHECK (discount_value > 0),
    min_order_amount  NUMERIC(12,2) NOT NULL DEFAULT 0,
    max_discount      NUMERIC(12,2) NOT NULL DEFAULT 0,
    active            BOOLEAN       NOT NULL DEFAULT TRUE,
    expires_at        TIMESTAMPTZ   NOT NULL,
    created_at        TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- 12. ORDERS
CREATE TABLE IF NOT EXISTS shopsphere.orders (
    id                       BIGSERIAL PRIMARY KEY,
    order_number             VARCHAR(40)   NOT NULL UNIQUE,
    user_id                  BIGINT        NOT NULL REFERENCES shopsphere.users(id),
    address_snapshot         TEXT          NOT NULL,
    subtotal                 NUMERIC(12,2) NOT NULL CHECK (subtotal >= 0),
    discount_amount          NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
    shipping_fee             NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (shipping_fee >= 0),
    tax_amount               NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (tax_amount >= 0),
    total_amount             NUMERIC(12,2) NOT NULL CHECK (total_amount >= 0),
    coupon_code              VARCHAR(40),
    payment_method           VARCHAR(30)   NOT NULL CHECK (payment_method IN ('GPAY_UPI', 'CARD', 'COD', 'NET_BANKING')),
    payment_status           VARCHAR(30)   NOT NULL DEFAULT 'PENDING' CHECK (payment_status IN ('PENDING', 'PAID', 'FAILED', 'REFUNDED', 'COD_PENDING')),
    status                   VARCHAR(30)   NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'CONFIRMED', 'PACKED', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED')),
    idempotency_key          VARCHAR(100)  NOT NULL UNIQUE,
    estimated_delivery_date  DATE,
    notes                    TEXT,
    cancellation_reason      VARCHAR(300),
    cancelled_at             TIMESTAMPTZ,
    created_at               TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at               TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_ss_orders_user ON shopsphere.orders(user_id);
CREATE INDEX IF NOT EXISTS idx_ss_orders_status ON shopsphere.orders(status);
CREATE INDEX IF NOT EXISTS idx_ss_orders_created ON shopsphere.orders(created_at DESC);

-- 13. ORDER ITEMS (with immutable price/name/image snapshots)
CREATE TABLE IF NOT EXISTS shopsphere.order_items (
    id                      BIGSERIAL PRIMARY KEY,
    order_id                BIGINT        NOT NULL REFERENCES shopsphere.orders(id) ON DELETE CASCADE,
    product_id              BIGINT        NOT NULL REFERENCES shopsphere.products(id),
    product_name_snapshot   VARCHAR(220)  NOT NULL,
    product_sku_snapshot    VARCHAR(80)   NOT NULL,
    product_image_snapshot  VARCHAR(600),
    quantity                INTEGER       NOT NULL CHECK (quantity > 0),
    unit_price_snapshot     NUMERIC(12,2) NOT NULL,
    mrp_snapshot            NUMERIC(12,2) NOT NULL,
    line_total              NUMERIC(12,2) NOT NULL,
    created_at              TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_ss_order_items_order ON shopsphere.order_items(order_id);

-- 14. PAYMENTS (never stores raw card numbers or CVV)
CREATE TABLE IF NOT EXISTS shopsphere.payments (
    id                 BIGSERIAL PRIMARY KEY,
    order_id           BIGINT        NOT NULL REFERENCES shopsphere.orders(id) ON DELETE CASCADE,
    payment_ref        VARCHAR(80)   NOT NULL UNIQUE,
    provider           VARCHAR(40)   NOT NULL,
    method             VARCHAR(30)   NOT NULL CHECK (method IN ('GPAY_UPI', 'CARD', 'COD', 'NET_BANKING')),
    amount             NUMERIC(12,2) NOT NULL,
    currency           VARCHAR(10)   NOT NULL DEFAULT 'INR',
    status             VARCHAR(30)   NOT NULL DEFAULT 'INITIATED' CHECK (status IN ('INITIATED', 'PENDING', 'SUCCEEDED', 'FAILED', 'REFUNDED')),
    upi_id             VARCHAR(120),
    masked_card_last4  VARCHAR(4),
    card_brand         VARCHAR(30),
    bank_name          VARCHAR(80),
    gateway_payload    TEXT,
    paid_at            TIMESTAMPTZ,
    created_at         TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at         TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_ss_payments_order ON shopsphere.payments(order_id);
CREATE INDEX IF NOT EXISTS idx_ss_payments_status ON shopsphere.payments(status);

-- 15. ORDER STATUS HISTORY
CREATE TABLE IF NOT EXISTS shopsphere.order_status_history (
    id              BIGSERIAL PRIMARY KEY,
    order_id        BIGINT      NOT NULL REFERENCES shopsphere.orders(id) ON DELETE CASCADE,
    status          VARCHAR(30) NOT NULL,
    note            VARCHAR(400),
    changed_by      BIGINT REFERENCES shopsphere.users(id) ON DELETE SET NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_ss_osh_order ON shopsphere.order_status_history(order_id);

-- 16. NOTIFICATIONS
CREATE TABLE IF NOT EXISTS shopsphere.notifications (
    id              BIGSERIAL PRIMARY KEY,
    user_id         BIGINT       NOT NULL REFERENCES shopsphere.users(id) ON DELETE CASCADE,
    title           VARCHAR(160) NOT NULL,
    message         VARCHAR(500) NOT NULL,
    type            VARCHAR(40)  NOT NULL DEFAULT 'ORDER',
    is_read         BOOLEAN      NOT NULL DEFAULT FALSE,
    link            VARCHAR(260),
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_ss_notifications_user ON shopsphere.notifications(user_id, is_read);
