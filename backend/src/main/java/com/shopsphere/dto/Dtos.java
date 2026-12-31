package com.shopsphere.dto;

import com.shopsphere.entity.OrderStatus;
import com.shopsphere.entity.PaymentMethod;
import com.shopsphere.entity.PaymentStatus;
import com.shopsphere.entity.PaymentTxnStatus;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;

public final class Dtos {
    private Dtos() {}

    // ===== Auth & User =====
    public record RegisterRequest(
            @NotBlank @Size(min = 2, max = 120) String fullName,
            @NotBlank @Email @Size(max = 180) String email,
            @NotBlank @Size(min = 6, max = 100) String password,
            @Size(max = 25) String phone
    ) {}

    public record LoginRequest(
            @NotBlank @Email String email,
            @NotBlank String password
    ) {}

    public record AuthResponse(String token, UserDto user) {}

    public record UserDto(
            Long id, String fullName, String email, String phone,
            String role, String avatarUrl, boolean active, OffsetDateTime createdAt
    ) {}

    public record UpdateProfileRequest(
            @NotBlank @Size(min = 2, max = 120) String fullName,
            @Size(max = 25) String phone,
            @Size(max = 500) String avatarUrl
    ) {}

    public record ChangePasswordRequest(
            @NotBlank String currentPassword,
            @NotBlank @Size(min = 6, max = 100) String newPassword
    ) {}

    // ===== Address =====
    public record AddressRequest(
            @NotBlank @Size(max = 40) String label,
            @NotBlank @Size(max = 120) String recipientName,
            @NotBlank @Pattern(regexp = "^[0-9+\\-\\s]{8,20}$", message = "Enter a valid phone number") String phone,
            @NotBlank @Size(max = 255) String line1,
            @Size(max = 255) String line2,
            @Size(max = 160) String landmark,
            @NotBlank @Size(max = 100) String city,
            @NotBlank @Size(max = 100) String state,
            @NotBlank @Pattern(regexp = "^[A-Za-z0-9\\-\\s]{4,12}$", message = "Enter a valid postal code") String postalCode,
            @Size(max = 80) String country,
            boolean isDefault
    ) {}

    public record AddressDto(
            Long id, String label, String recipientName, String phone,
            String line1, String line2, String landmark, String city,
            String state, String postalCode, String country, boolean isDefault
    ) {}

    // ===== Category =====
    public record CategoryRequest(
            @NotBlank @Size(max = 120) String name,
            @Size(max = 140) String slug,
            String description,
            @Size(max = 60) String iconName,
            @Size(max = 500) String imageUrl,
            int displayOrder,
            boolean active
    ) {}

    public record CategoryDto(
            Long id, String name, String slug, String description,
            String iconName, String imageUrl, int displayOrder, boolean active, long productCount
    ) {}

    // ===== Product =====
    public record ProductImageDto(Long id, String imageUrl, String altText, boolean isPrimary, int sortOrder) {}

    public record ProductDto(
            Long id, Long categoryId, String categoryName, String categorySlug,
            String sku, String name, String slug, String brand,
            String shortDescription, String description,
            BigDecimal price, BigDecimal mrp, int discountPercent,
            int stockQuantity, int availableStock,
            BigDecimal ratingAvg, int reviewCount, String badge,
            List<String> highlights, Map<String, String> specs,
            String warrantyInfo, String returnPolicy,
            boolean isFeatured, boolean isFlashDeal, boolean active,
            String primaryImage, List<ProductImageDto> images,
            OffsetDateTime createdAt, OffsetDateTime updatedAt
    ) {}

    public record ProductRequest(
            @NotNull Long categoryId,
            @NotBlank @Size(max = 80) String sku,
            @NotBlank @Size(max = 220) String name,
            @NotBlank @Size(max = 120) String brand,
            @Size(max = 400) String shortDescription,
            @NotBlank String description,
            @NotNull @DecimalMin("0.01") BigDecimal price,
            @NotNull @DecimalMin("0.01") BigDecimal mrp,
            @Min(0) @Max(95) Integer discountPercent,
            @Min(0) int stockQuantity,
            @Size(max = 40) String badge,
            List<String> highlights,
            Map<String, String> specs,
            @Size(max = 200) String warrantyInfo,
            @Size(max = 200) String returnPolicy,
            boolean isFeatured,
            boolean isFlashDeal,
            boolean active,
            List<String> imageUrls
    ) {}

    public record ReviewRequest(
            @Min(1) @Max(5) int rating,
            @NotBlank @Size(max = 160) String title,
            @NotBlank @Size(max = 1500) String comment
    ) {}

    public record ReviewDto(
            Long id, Long userId, String userName, int rating,
            String title, String comment, boolean verifiedPurchase, OffsetDateTime createdAt
    ) {}

    // ===== Cart & Wishlist =====
    public record CartItemRequest(
            @NotNull Long productId,
            @Min(1) @Max(50) int quantity
    ) {}

    public record UpdateCartQtyRequest(@Min(1) @Max(50) int quantity) {}

    public record CartItemDto(
            Long id, Long productId, String productName, String productSlug, String brand,
            String primaryImage, BigDecimal unitPrice, BigDecimal mrp, int discountPercent,
            int quantity, int availableStock, BigDecimal lineTotal, BigDecimal lineSavings
    ) {}

    public record CartDto(
            Long id, List<CartItemDto> items, int totalItems,
            BigDecimal subtotal, BigDecimal totalMrp, BigDecimal totalSavings,
            BigDecimal shippingFee, BigDecimal estimatedTax, BigDecimal grandTotal
    ) {}

    public record CouponDto(
            Long id, String code, String description, String discountType,
            BigDecimal discountValue, BigDecimal minOrderAmount, BigDecimal maxDiscount
    ) {}

    public record ApplyCouponResponse(
            String code, String description, BigDecimal discountAmount, BigDecimal finalTotal
    ) {}

    // ===== Orders & Payments =====
    public record CheckoutRequest(
            @NotNull Long addressId,
            @NotNull PaymentMethod paymentMethod,
            @NotBlank @Size(min = 8, max = 100) String idempotencyKey,
            String couponCode,
            String upiId,
            @Size(min = 4, max = 4) String cardLast4,
            String cardBrand,
            String bankName,
            @Size(max = 400) String notes,
            boolean simulateFailure
    ) {}

    public record OrderItemDto(
            Long id, Long productId, String productName, String productSku,
            String productImage, int quantity, BigDecimal unitPrice,
            BigDecimal mrp, BigDecimal lineTotal
    ) {}

    public record PaymentDto(
            Long id, String paymentRef, String provider, PaymentMethod method,
            BigDecimal amount, String currency, PaymentTxnStatus status,
            String upiId, String maskedCardLast4, String cardBrand, String bankName,
            OffsetDateTime paidAt, OffsetDateTime createdAt
    ) {}

    public record OrderStatusHistoryDto(
            Long id, String status, String note, OffsetDateTime createdAt
    ) {}

    public record OrderDto(
            Long id, String orderNumber, Long userId, String customerName, String customerEmail,
            AddressDto address,
            BigDecimal subtotal, BigDecimal discountAmount, BigDecimal shippingFee,
            BigDecimal taxAmount, BigDecimal totalAmount, String couponCode,
            PaymentMethod paymentMethod, PaymentStatus paymentStatus, OrderStatus status,
            boolean cancellable, LocalDate estimatedDeliveryDate, String notes,
            String cancellationReason, OffsetDateTime cancelledAt,
            List<OrderItemDto> items, List<OrderStatusHistoryDto> statusHistory,
            List<PaymentDto> payments, OffsetDateTime createdAt, OffsetDateTime updatedAt
    ) {}

    public record CancelOrderRequest(@Size(max = 300) String reason) {}

    public record UpdateOrderStatusRequest(@NotNull OrderStatus status, @Size(max = 300) String note) {}

    public record PaymentWebhookRequest(
            @NotBlank String paymentRef,
            @NotBlank String status,
            @NotBlank String signature,
            String gatewayNote
    ) {}

    // ===== Notifications =====
    public record NotificationDto(
            Long id, String title, String message, String type,
            boolean isRead, String link, OffsetDateTime createdAt
    ) {}

    // ===== Admin Analytics =====
    public record RevenuePointDto(String label, BigDecimal revenue, long orders) {}
    public record CategorySalesDto(String category, BigDecimal revenue, long unitsSold) {}
    public record AdminPaymentRowDto(
            Long id, Long orderId, String orderNumber, String customerName,
            String paymentRef, String provider, PaymentMethod method,
            BigDecimal amount, PaymentTxnStatus status, String upiId,
            String maskedCardLast4, String cardBrand, OffsetDateTime paidAt, OffsetDateTime createdAt
    ) {}

    public record AdminDashboardDto(
            BigDecimal totalRevenue,
            long totalOrders,
            long pendingOrders,
            long deliveredOrders,
            long cancelledOrders,
            long totalProducts,
            long lowStockProducts,
            long totalCustomers,
            List<RevenuePointDto> revenueTrend,
            List<CategorySalesDto> categorySales,
            List<OrderDto> recentOrders
    ) {}

    // ===== Generic Page Response =====
    public record PageResponse<T>(
            List<T> content, int page, int size, long totalElements,
            int totalPages, boolean first, boolean last
    ) {}
}
