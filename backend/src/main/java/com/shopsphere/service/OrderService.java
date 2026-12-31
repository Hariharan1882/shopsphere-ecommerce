package com.shopsphere.service;

import com.shopsphere.dto.Dtos.*;
import com.shopsphere.entity.*;
import com.shopsphere.exception.ApiException;
import com.shopsphere.repository.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.format.DateTimeFormatter;
import java.util.HexFormat;
import java.util.Optional;
import java.util.UUID;

@Service
public class OrderService {
    private final OrderRepository orderRepo;
    private final CartService cartService;
    private final CartRepository cartRepo;
    private final AddressRepository addressRepo;
    private final ProductRepository productRepo;
    private final CouponRepository couponRepo;
    private final PaymentRepository paymentRepo;
    private final UserRepository userRepo;
    private final NotificationService notificationService;
    private final DtoMapper mapper;
    private final String webhookSecret;

    public OrderService(OrderRepository orderRepo,
                        CartService cartService,
                        CartRepository cartRepo,
                        AddressRepository addressRepo,
                        ProductRepository productRepo,
                        CouponRepository couponRepo,
                        PaymentRepository paymentRepo,
                        UserRepository userRepo,
                        NotificationService notificationService,
                        DtoMapper mapper,
                        @Value("${app.payment.webhook-secret}") String webhookSecret) {
        this.orderRepo = orderRepo;
        this.cartService = cartService;
        this.cartRepo = cartRepo;
        this.addressRepo = addressRepo;
        this.productRepo = productRepo;
        this.couponRepo = couponRepo;
        this.paymentRepo = paymentRepo;
        this.userRepo = userRepo;
        this.notificationService = notificationService;
        this.mapper = mapper;
        this.webhookSecret = webhookSecret;
    }

    @Transactional
    public OrderDto checkout(Long userId, CheckoutRequest req) {
        // 1. Idempotency check prevents duplicate order submissions
        Optional<Order> existing = orderRepo.findByIdempotencyKey(req.idempotencyKey().trim());
        if (existing.isPresent()) {
            return mapper.toOrderDto(existing.get());
        }

        User user = userRepo.findById(userId).orElseThrow(() -> ApiException.notFound("User not found"));
        Address addr = addressRepo.findByIdAndUserId(req.addressId(), userId)
                .orElseThrow(() -> ApiException.badRequest("Selected delivery address was not found"));
        Cart cart = cartService.getOrCreateCart(userId);
        if (cart.getItems().isEmpty()) {
            throw ApiException.badRequest("Your shopping cart is empty");
        }

        // 2. Validate payment-method specific inputs (never accept or store raw card numbers/CVV)
        if (req.paymentMethod() == PaymentMethod.GPAY_UPI) {
            if (req.upiId() == null || !req.upiId().trim().matches("^[\\w.\\-]{2,64}@[a-zA-Z]{2,32}$")) {
                throw ApiException.badRequest("Enter a valid UPI ID (e.g. name@okaxis or name@okicici)");
            }
        } else if (req.paymentMethod() == PaymentMethod.CARD) {
            if (req.cardLast4() == null || !req.cardLast4().matches("^[0-9]{4}$")) {
                throw ApiException.badRequest("Card tokenization metadata missing (last 4 digits)");
            }
        }

        // 3. Validate availability & compute authoritative backend totals
        BigDecimal subtotal = BigDecimal.ZERO;
        for (CartItem ci : cart.getItems()) {
            Product p = ci.getProduct();
            if (!p.isActive()) {
                throw ApiException.badRequest("Product is no longer available: " + p.getName());
            }
            if (ci.getQuantity() > p.getAvailableStock()) {
                throw ApiException.badRequest("Insufficient stock for " + p.getName()
                        + ". Available: " + p.getAvailableStock());
            }
            subtotal = subtotal.add(p.getPrice().multiply(BigDecimal.valueOf(ci.getQuantity())));
        }

        // 4. Validate optional coupon server-side
        BigDecimal discount = BigDecimal.ZERO;
        String appliedCoupon = null;
        if (req.couponCode() != null && !req.couponCode().isBlank()) {
            Coupon c = couponRepo.findByCodeIgnoreCaseAndActiveTrue(req.couponCode().trim())
                    .orElseThrow(() -> ApiException.badRequest("Invalid coupon code"));
            if (c.getExpiresAt().isBefore(OffsetDateTime.now())) {
                throw ApiException.badRequest("Coupon has expired");
            }
            if (subtotal.compareTo(c.getMinOrderAmount()) < 0) {
                throw ApiException.badRequest("Order does not meet coupon minimum of ₹" + c.getMinOrderAmount());
            }
            discount = cartService.computeCouponDiscount(c, subtotal);
            appliedCoupon = c.getCode();
        }

        BigDecimal shipping = DtoMapper.calcShipping(subtotal);
        BigDecimal taxable = subtotal.subtract(discount).max(BigDecimal.ZERO);
        BigDecimal tax = DtoMapper.calcTax(taxable);
        BigDecimal total = taxable.add(shipping).add(tax);

        // 5. Create Order with immutable address snapshot
        Order order = new Order();
        order.setOrderNumber("SS-" + LocalDate.now().format(DateTimeFormatter.BASIC_ISO_DATE) + "-"
                + UUID.randomUUID().toString().substring(0, 6).toUpperCase());
        order.setUser(user);
        order.setAddressSnapshot(mapper.toJson(mapper.toAddressDto(addr)));
        order.setSubtotal(subtotal);
        order.setDiscountAmount(discount);
        order.setShippingFee(shipping);
        order.setTaxAmount(tax);
        order.setTotalAmount(total);
        order.setCouponCode(appliedCoupon);
        order.setPaymentMethod(req.paymentMethod());
        order.setIdempotencyKey(req.idempotencyKey().trim());
        order.setEstimatedDeliveryDate(LocalDate.now().plusDays(4));
        order.setNotes(req.notes());

        // 6. Deduct inventory and snapshot order items
        for (CartItem ci : cart.getItems()) {
            Product p = ci.getProduct();
            p.setStockQuantity(p.getStockQuantity() - ci.getQuantity());
            productRepo.save(p);

            String primaryImg = p.getImages().stream()
                    .filter(ProductImage::isPrimary)
                    .map(ProductImage::getImageUrl)
                    .findFirst()
                    .orElse(p.getImages().isEmpty() ? null : p.getImages().get(0).getImageUrl());

            OrderItem oi = new OrderItem();
            oi.setOrder(order);
            oi.setProduct(p);
            oi.setProductNameSnapshot(p.getName());
            oi.setProductSkuSnapshot(p.getSku());
            oi.setProductImageSnapshot(primaryImg);
            oi.setQuantity(ci.getQuantity());
            oi.setUnitPriceSnapshot(p.getPrice());
            oi.setMrpSnapshot(p.getMrp());
            oi.setLineTotal(p.getPrice().multiply(BigDecimal.valueOf(ci.getQuantity())));
            order.getItems().add(oi);
        }

        // 7. Create payment record via sandbox processor
        Payment payment = new Payment();
        payment.setOrder(order);
        payment.setPaymentRef("PAY-" + UUID.randomUUID().toString().replace("-", "").substring(0, 12).toUpperCase());
        payment.setMethod(req.paymentMethod());
        payment.setAmount(total);
        payment.setCurrency("INR");

        if (req.paymentMethod() == PaymentMethod.COD) {
            payment.setProvider("ShopSphere COD");
            payment.setStatus(PaymentTxnStatus.PENDING);
            order.setPaymentStatus(PaymentStatus.COD_PENDING);
            order.setStatus(OrderStatus.CONFIRMED);
            addHistory(order, "CONFIRMED", "Order placed with Cash on Delivery. Pay ₹" + total + " upon delivery.", user);
        } else if (req.simulateFailure()) {
            payment.setProvider(providerFor(req.paymentMethod()));
            payment.setUpiId(req.upiId());
            payment.setMaskedCardLast4(req.cardLast4());
            payment.setCardBrand(req.cardBrand());
            payment.setBankName(req.bankName());
            payment.setStatus(PaymentTxnStatus.FAILED);
            payment.setGatewayPayload("{\"mode\":\"SANDBOX\",\"result\":\"SIMULATED_DECLINE\"}");
            order.setPaymentStatus(PaymentStatus.FAILED);
            order.setStatus(OrderStatus.PENDING);
            addHistory(order, "PENDING", "Sandbox payment declined. Order awaiting retry.", user);
        } else {
            payment.setProvider(providerFor(req.paymentMethod()));
            payment.setUpiId(req.upiId());
            payment.setMaskedCardLast4(req.cardLast4());
            payment.setCardBrand(req.cardBrand());
            payment.setBankName(req.bankName());
            payment.setStatus(PaymentTxnStatus.SUCCEEDED);
            payment.setPaidAt(OffsetDateTime.now());
            payment.setGatewayPayload("{\"mode\":\"SANDBOX\",\"verified\":true,\"method\":\"" + req.paymentMethod() + "\"}");
            order.setPaymentStatus(PaymentStatus.PAID);
            order.setStatus(OrderStatus.CONFIRMED);
            addHistory(order, "CONFIRMED", "Payment verified via " + payment.getProvider() + " (" + payment.getPaymentRef() + ").", user);
        }

        order.getPayments().add(payment);
        order = orderRepo.save(order);

        // 8. Clear cart & send notification
        cart.getItems().clear();
        cartRepo.save(cart);

        notificationService.create(user,
                "Order " + order.getOrderNumber() + " " + order.getStatus().name(),
                "Your order of ₹" + order.getTotalAmount() + " (" + order.getPaymentMethod() + ") has been recorded.",
                "ORDER", "/orders/" + order.getId());

        return mapper.toOrderDto(order);
    }

    @Transactional(readOnly = true)
    public PageResponse<OrderDto> listUserOrders(Long userId, int page, int size) {
        Page<OrderDto> p = orderRepo.findByUserIdOrderByCreatedAtDesc(
                userId, PageRequest.of(Math.max(0, page), Math.min(50, Math.max(1, size))))
                .map(mapper::toOrderDto);
        return mapper.toPage(p);
    }

    @Transactional(readOnly = true)
    public OrderDto getUserOrder(Long userId, Long orderId) {
        Order o = orderRepo.findByIdAndUserId(orderId, userId)
                .orElseThrow(() -> ApiException.notFound("Order not found"));
        return mapper.toOrderDto(o);
    }

    @Transactional
    public OrderDto cancelUserOrder(Long userId, Long orderId, String reason) {
        Order o = orderRepo.findByIdAndUserId(orderId, userId)
                .orElseThrow(() -> ApiException.notFound("Order not found"));
        if (!o.getStatus().isCancellable()) {
            throw ApiException.badRequest("Orders in status " + o.getStatus() + " cannot be cancelled");
        }
        User actor = userRepo.findById(userId).orElse(null);
        performCancellation(o, reason != null && !reason.isBlank() ? reason.trim() : "Cancelled by customer", actor);
        return mapper.toOrderDto(orderRepo.save(o));
    }

    @Transactional
    public OrderDto updateOrderStatusAdmin(Long adminId, Long orderId, UpdateOrderStatusRequest req) {
        Order o = orderRepo.findById(orderId)
                .orElseThrow(() -> ApiException.notFound("Order not found"));
        User admin = userRepo.findById(adminId).orElse(null);
        if (o.getStatus() == OrderStatus.CANCELLED) {
            throw ApiException.badRequest("Cancelled orders cannot be transitioned further");
        }
        if (req.status() == OrderStatus.CANCELLED) {
            performCancellation(o, req.note() != null ? req.note() : "Cancelled by admin", admin);
        } else {
            o.setStatus(req.status());
            if (req.status() == OrderStatus.DELIVERED && o.getPaymentMethod() == PaymentMethod.COD) {
                o.setPaymentStatus(PaymentStatus.PAID);
                o.getPayments().stream().findFirst().ifPresent(pm -> {
                    pm.setStatus(PaymentTxnStatus.SUCCEEDED);
                    pm.setPaidAt(OffsetDateTime.now());
                });
            }
            addHistory(o, req.status().name(),
                    req.note() != null && !req.note().isBlank() ? req.note() : "Order status updated to " + req.status(),
                    admin);
        }
        o = orderRepo.save(o);
        notificationService.create(o.getUser(),
                "Order " + o.getOrderNumber() + " → " + o.getStatus().name(),
                "Latest update: " + (req.note() != null && !req.note().isBlank() ? req.note() : "Status changed to " + o.getStatus()),
                "ORDER", "/orders/" + o.getId());
        return mapper.toOrderDto(o);
    }

    @Transactional
    public PaymentDto processWebhook(PaymentWebhookRequest req) {
        String expectedSig = hmacSha256(req.paymentRef() + ":" + req.status().toUpperCase(), webhookSecret);
        if (!expectedSig.equalsIgnoreCase(req.signature())) {
            throw ApiException.unauthorized("Invalid payment webhook signature");
        }
        Payment pm = paymentRepo.findByPaymentRef(req.paymentRef())
                .orElseThrow(() -> ApiException.notFound("Payment reference not found"));
        Order order = pm.getOrder();
        String norm = req.status().toUpperCase();
        if ("SUCCEEDED".equals(norm) || "PAID".equals(norm)) {
            pm.setStatus(PaymentTxnStatus.SUCCEEDED);
            pm.setPaidAt(OffsetDateTime.now());
            order.setPaymentStatus(PaymentStatus.PAID);
            if (order.getStatus() == OrderStatus.PENDING) {
                order.setStatus(OrderStatus.CONFIRMED);
            }
            addHistory(order, order.getStatus().name(), "Server-side webhook confirmed payment " + pm.getPaymentRef(), null);
        } else if ("FAILED".equals(norm)) {
            pm.setStatus(PaymentTxnStatus.FAILED);
            order.setPaymentStatus(PaymentStatus.FAILED);
            addHistory(order, order.getStatus().name(), "Payment failed webhook: " + req.gatewayNote(), null);
        } else if ("REFUNDED".equals(norm)) {
            pm.setStatus(PaymentTxnStatus.REFUNDED);
            order.setPaymentStatus(PaymentStatus.REFUNDED);
        }
        paymentRepo.save(pm);
        orderRepo.save(order);
        return new PaymentDto(pm.getId(), pm.getPaymentRef(), pm.getProvider(), pm.getMethod(),
                pm.getAmount(), pm.getCurrency(), pm.getStatus(), pm.getUpiId(),
                pm.getMaskedCardLast4(), pm.getCardBrand(), pm.getBankName(),
                pm.getPaidAt(), pm.getCreatedAt());
    }

    private void performCancellation(Order o, String reason, User actor) {
        // Restore product inventory safely
        for (OrderItem oi : o.getItems()) {
            Product p = oi.getProduct();
            p.setStockQuantity(p.getStockQuantity() + oi.getQuantity());
            productRepo.save(p);
        }
        o.setStatus(OrderStatus.CANCELLED);
        o.setCancellationReason(reason);
        o.setCancelledAt(OffsetDateTime.now());
        if (o.getPaymentStatus() == PaymentStatus.PAID) {
            o.setPaymentStatus(PaymentStatus.REFUNDED);
            o.getPayments().forEach(pm -> {
                if (pm.getStatus() == PaymentTxnStatus.SUCCEEDED) {
                    pm.setStatus(PaymentTxnStatus.REFUNDED);
                }
            });
        }
        addHistory(o, "CANCELLED", "Order cancelled (" + reason + "). Stock restored automatically.", actor);
    }

    private void addHistory(Order order, String status, String note, User actor) {
        OrderStatusHistory h = new OrderStatusHistory();
        h.setOrder(order);
        h.setStatus(status);
        h.setNote(note);
        h.setChangedBy(actor);
        order.getStatusHistory().add(h);
    }

    private String providerFor(PaymentMethod method) {
        return switch (method) {
            case GPAY_UPI -> "Google Pay / UPI Sandbox";
            case CARD -> "ShopSphere Card Gateway";
            case NET_BANKING -> "NetBanking Sandbox";
            case COD -> "ShopSphere COD";
        };
    }

    public static String hmacSha256(String data, String secret) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException("HMAC computation failed", e);
        }
    }
}
