package com.shopsphere.config;

import com.shopsphere.entity.*;
import com.shopsphere.repository.*;
import com.shopsphere.service.DtoMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

@Component
public class DemoDataSeeder implements CommandLineRunner {
    private static final Logger log = LoggerFactory.getLogger(DemoDataSeeder.class);

    private final UserRepository userRepo;
    private final AddressRepository addressRepo;
    private final CartRepository cartRepo;
    private final WishlistRepository wishlistRepo;
    private final ProductRepository productRepo;
    private final ProductReviewRepository reviewRepo;
    private final OrderRepository orderRepo;
    private final NotificationRepository notificationRepo;
    private final PasswordEncoder passwordEncoder;
    private final DtoMapper mapper;
    private final boolean enabled;

    public DemoDataSeeder(UserRepository userRepo,
                          AddressRepository addressRepo,
                          CartRepository cartRepo,
                          WishlistRepository wishlistRepo,
                          ProductRepository productRepo,
                          ProductReviewRepository reviewRepo,
                          OrderRepository orderRepo,
                          NotificationRepository notificationRepo,
                          PasswordEncoder passwordEncoder,
                          DtoMapper mapper,
                          @Value("${app.seed.demo-data:true}") boolean enabled) {
        this.userRepo = userRepo;
        this.addressRepo = addressRepo;
        this.cartRepo = cartRepo;
        this.wishlistRepo = wishlistRepo;
        this.productRepo = productRepo;
        this.reviewRepo = reviewRepo;
        this.orderRepo = orderRepo;
        this.notificationRepo = notificationRepo;
        this.passwordEncoder = passwordEncoder;
        this.mapper = mapper;
        this.enabled = enabled;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (!enabled) return;

        // 1. Seed Admin account
        User admin = userRepo.findByEmailIgnoreCase("admin@shopsphere.com").orElseGet(() -> {
            User u = new User();
            u.setFullName("Aarav Mehta");
            u.setEmail("admin@shopsphere.com");
            u.setPasswordHash(passwordEncoder.encode("Admin@123"));
            u.setPhone("+91 98765 00001");
            u.setRole(UserRole.ADMIN);
            u.setActive(true);
            u = userRepo.save(u);
            ensureCartAndWishlist(u);
            log.info("Seeded default admin account: admin@shopsphere.com");
            return u;
        });

        // 2. Seed Customer account
        User customer = userRepo.findByEmailIgnoreCase("customer@shopsphere.com").orElseGet(() -> {
            User u = new User();
            u.setFullName("Priya Sharma");
            u.setEmail("customer@shopsphere.com");
            u.setPasswordHash(passwordEncoder.encode("Shop@123"));
            u.setPhone("+91 98765 43210");
            u.setRole(UserRole.CUSTOMER);
            u.setActive(true);
            u = userRepo.save(u);
            ensureCartAndWishlist(u);
            log.info("Seeded default customer account: customer@shopsphere.com");
            return u;
        });

        // 3. Seed secondary shoppers for realistic analytics
        User shopper2 = userRepo.findByEmailIgnoreCase("rohan.verma@shopsphere.com").orElseGet(() -> {
            User u = new User();
            u.setFullName("Rohan Verma");
            u.setEmail("rohan.verma@shopsphere.com");
            u.setPasswordHash(passwordEncoder.encode("Shop@123"));
            u.setPhone("+91 98111 22334");
            u.setRole(UserRole.CUSTOMER);
            u = userRepo.save(u);
            ensureCartAndWishlist(u);
            return u;
        });

        // 4. Seed delivery address for customer if empty
        List<Address> existingAddrs = addressRepo.findByUserIdOrderByIsDefaultDescCreatedAtDesc(customer.getId());
        Address defaultAddr;
        if (existingAddrs.isEmpty()) {
            defaultAddr = new Address();
            defaultAddr.setUser(customer);
            defaultAddr.setLabel("Home");
            defaultAddr.setRecipientName("Priya Sharma");
            defaultAddr.setPhone("+91 98765 43210");
            defaultAddr.setLine1("42, Indiranagar 100 Feet Road");
            defaultAddr.setLine2("Apartment 4B, Palm Grove Residency");
            defaultAddr.setLandmark("Near Metro Station");
            defaultAddr.setCity("Bengaluru");
            defaultAddr.setState("Karnataka");
            defaultAddr.setPostalCode("560038");
            defaultAddr.setCountry("India");
            defaultAddr.setDefault(true);
            defaultAddr = addressRepo.save(defaultAddr);

            Address office = new Address();
            office.setUser(customer);
            office.setLabel("Work");
            office.setRecipientName("Priya Sharma");
            office.setPhone("+91 98765 43210");
            office.setLine1("Tower C, Embassy Tech Village");
            office.setLine2("Outer Ring Road, Devarabeesanahalli");
            office.setCity("Bengaluru");
            office.setState("Karnataka");
            office.setPostalCode("560103");
            office.setCountry("India");
            office.setDefault(false);
            addressRepo.save(office);
        } else {
            defaultAddr = existingAddrs.get(0);
        }

        // 5. Seed sample orders and reviews once so dashboard charts are populated with real DB rows
        if (orderRepo.count() == 0) {
            List<Product> featured = productRepo.findTop16ByActiveTrueAndIsFeaturedTrueOrderByRatingAvgDesc();
            if (featured.size() >= 6) {
                seedOrder(customer, defaultAddr, featured.get(0), 1, OrderStatus.DELIVERED,
                        PaymentMethod.GPAY_UPI, PaymentStatus.PAID, "priya@okaxis", 5);
                seedOrder(customer, defaultAddr, featured.get(1), 1, OrderStatus.SHIPPED,
                        PaymentMethod.CARD, PaymentStatus.PAID, null, 2);
                seedOrder(customer, defaultAddr, featured.get(2), 2, OrderStatus.CONFIRMED,
                        PaymentMethod.COD, PaymentStatus.COD_PENDING, null, 1);
                seedOrder(shopper2, defaultAddr, featured.get(3), 1, OrderStatus.DELIVERED,
                        PaymentMethod.GPAY_UPI, PaymentStatus.PAID, "rohan@okhdfcbank", 4);
                seedOrder(shopper2, defaultAddr, featured.get(4), 1, OrderStatus.DELIVERED,
                        PaymentMethod.GPAY_UPI, PaymentStatus.PAID, "rohan@okhdfcbank", 3);
                seedOrder(customer, defaultAddr, featured.get(5), 1, OrderStatus.PACKED,
                        PaymentMethod.GPAY_UPI, PaymentStatus.PAID, "priya@okaxis", 0);

                // Welcome notification
                Notification n = new Notification();
                n.setUser(customer);
                n.setTitle("Your ShopSphere order is on the way!");
                n.setMessage("Order featuring " + featured.get(1).getName() + " has been shipped.");
                n.setType("ORDER");
                n.setLink("/orders");
                notificationRepo.save(n);

                // Seed initial reviews on top 3 products
                for (int i = 0; i < 3; i++) {
                    Product p = featured.get(i);
                    if (reviewRepo.findByProductIdOrderByCreatedAtDesc(p.getId()).isEmpty()) {
                        ProductReview r = new ProductReview();
                        r.setProduct(p);
                        r.setUser(customer);
                        r.setRating(5);
                        r.setTitle("Worth every rupee!");
                        r.setComment("Genuine product, super fast delivery, and sleek packaging. Highly recommended on ShopSphere!");
                        r.setVerifiedPurchase(true);
                        reviewRepo.save(r);

                        ProductReview r2 = new ProductReview();
                        r2.setProduct(p);
                        r2.setUser(shopper2);
                        r2.setRating(4);
                        r2.setTitle("Great quality and value");
                        r2.setComment("Matches the photos and description closely. Good festive discount price.");
                        r2.setVerifiedPurchase(true);
                        reviewRepo.save(r2);
                    }
                }
                log.info("Seeded sample orders and product reviews into NeonDB shopsphere schema");
            }
        }
    }

    private void ensureCartAndWishlist(User u) {
        if (cartRepo.findByUserId(u.getId()).isEmpty()) {
            Cart c = new Cart();
            c.setUser(u);
            cartRepo.save(c);
        }
        if (wishlistRepo.findByUserId(u.getId()).isEmpty()) {
            Wishlist w = new Wishlist();
            w.setUser(u);
            wishlistRepo.save(w);
        }
    }

    private void seedOrder(User user, Address addr, Product p, int qty,
                           OrderStatus status, PaymentMethod method, PaymentStatus payStatus,
                           String upiId, int daysAgo) {
        BigDecimal subtotal = p.getPrice().multiply(BigDecimal.valueOf(qty));
        BigDecimal shipping = DtoMapper.calcShipping(subtotal);
        BigDecimal tax = DtoMapper.calcTax(subtotal);
        BigDecimal total = subtotal.add(shipping).add(tax);

        Order o = new Order();
        o.setOrderNumber("SS-SEED-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase());
        o.setUser(user);
        o.setAddressSnapshot(mapper.toJson(mapper.toAddressDto(addr)));
        o.setSubtotal(subtotal);
        o.setDiscountAmount(BigDecimal.ZERO);
        o.setShippingFee(shipping);
        o.setTaxAmount(tax);
        o.setTotalAmount(total);
        o.setPaymentMethod(method);
        o.setPaymentStatus(payStatus);
        o.setStatus(status);
        o.setIdempotencyKey("seed-" + UUID.randomUUID());
        o.setEstimatedDeliveryDate(LocalDate.now().plusDays(Math.max(0, 4 - daysAgo)));

        String img = p.getImages().stream()
                .filter(ProductImage::isPrimary)
                .map(ProductImage::getImageUrl)
                .findFirst().orElse(null);
        OrderItem oi = new OrderItem();
        oi.setOrder(o);
        oi.setProduct(p);
        oi.setProductNameSnapshot(p.getName());
        oi.setProductSkuSnapshot(p.getSku());
        oi.setProductImageSnapshot(img);
        oi.setQuantity(qty);
        oi.setUnitPriceSnapshot(p.getPrice());
        oi.setMrpSnapshot(p.getMrp());
        oi.setLineTotal(subtotal);
        o.getItems().add(oi);

        Payment pm = new Payment();
        pm.setOrder(o);
        pm.setPaymentRef("PAY-SEED-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        pm.setProvider(method == PaymentMethod.GPAY_UPI ? "Google Pay / UPI Sandbox"
                : method == PaymentMethod.CARD ? "ShopSphere Card Gateway" : "ShopSphere COD");
        pm.setMethod(method);
        pm.setAmount(total);
        pm.setStatus(payStatus == PaymentStatus.PAID ? PaymentTxnStatus.SUCCEEDED : PaymentTxnStatus.PENDING);
        pm.setUpiId(upiId);
        if (method == PaymentMethod.CARD) {
            pm.setMaskedCardLast4("4242");
            pm.setCardBrand("VISA");
        }
        if (payStatus == PaymentStatus.PAID) pm.setPaidAt(OffsetDateTime.now().minusDays(daysAgo));
        o.getPayments().add(pm);

        OrderStatusHistory h1 = new OrderStatusHistory();
        h1.setOrder(o);
        h1.setStatus("CONFIRMED");
        h1.setNote("Order confirmed and received by ShopSphere.");
        o.getStatusHistory().add(h1);

        if (status != OrderStatus.CONFIRMED && status != OrderStatus.PENDING) {
            OrderStatusHistory h2 = new OrderStatusHistory();
            h2.setOrder(o);
            h2.setStatus(status.name());
            h2.setNote("Order progressed to " + status.name() + ".");
            o.getStatusHistory().add(h2);
        }

        orderRepo.save(o);
    }
}
