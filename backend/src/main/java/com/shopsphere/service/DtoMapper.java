package com.shopsphere.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.shopsphere.dto.Dtos.*;
import com.shopsphere.entity.*;
import org.springframework.data.domain.Page;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.*;

@Component
public class DtoMapper {
    private final ObjectMapper objectMapper;

    public DtoMapper(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public UserDto toUserDto(User u) {
        return new UserDto(u.getId(), u.getFullName(), u.getEmail(), u.getPhone(),
                u.getRole().name(), u.getAvatarUrl(), u.isActive(), u.getCreatedAt());
    }

    public AddressDto toAddressDto(Address a) {
        return new AddressDto(a.getId(), a.getLabel(), a.getRecipientName(), a.getPhone(),
                a.getLine1(), a.getLine2(), a.getLandmark(), a.getCity(), a.getState(),
                a.getPostalCode(), a.getCountry(), a.isDefault());
    }

    public CategoryDto toCategoryDto(ProductCategory c, long count) {
        return new CategoryDto(c.getId(), c.getName(), c.getSlug(), c.getDescription(),
                c.getIconName(), c.getImageUrl(), c.getDisplayOrder(), c.isActive(), count);
    }

    public ProductDto toProductDto(Product p) {
        List<ProductImageDto> imgs = p.getImages().stream()
                .sorted(Comparator.comparingInt(ProductImage::getSortOrder))
                .map(i -> new ProductImageDto(i.getId(), i.getImageUrl(), i.getAltText(), i.isPrimary(), i.getSortOrder()))
                .toList();
        String primary = imgs.stream()
                .filter(ProductImageDto::isPrimary)
                .map(ProductImageDto::imageUrl)
                .findFirst()
                .orElse(imgs.isEmpty() ? null : imgs.get(0).imageUrl());

        return new ProductDto(
                p.getId(),
                p.getCategory().getId(),
                p.getCategory().getName(),
                p.getCategory().getSlug(),
                p.getSku(), p.getName(), p.getSlug(), p.getBrand(),
                p.getShortDescription(), p.getDescription(),
                p.getPrice(), p.getMrp(), p.getDiscountPercent(),
                p.getStockQuantity(), p.getAvailableStock(),
                p.getRatingAvg(), p.getReviewCount(), p.getBadge(),
                parseList(p.getHighlights()),
                parseMap(p.getSpecs()),
                p.getWarrantyInfo(), p.getReturnPolicy(),
                p.isFeatured(), p.isFlashDeal(), p.isActive(),
                primary, imgs, p.getCreatedAt(), p.getUpdatedAt()
        );
    }

    public OrderDto toOrderDto(Order o) {
        AddressDto addr = null;
        try {
            addr = objectMapper.readValue(o.getAddressSnapshot(), AddressDto.class);
        } catch (Exception ignored) {}

        List<OrderItemDto> items = o.getItems().stream()
                .map(oi -> new OrderItemDto(
                        oi.getId(), oi.getProduct().getId(), oi.getProductNameSnapshot(),
                        oi.getProductSkuSnapshot(), oi.getProductImageSnapshot(),
                        oi.getQuantity(), oi.getUnitPriceSnapshot(), oi.getMrpSnapshot(), oi.getLineTotal()))
                .toList();

        List<OrderStatusHistoryDto> history = o.getStatusHistory().stream()
                .map(h -> new OrderStatusHistoryDto(h.getId(), h.getStatus(), h.getNote(), h.getCreatedAt()))
                .toList();

        List<PaymentDto> payments = o.getPayments().stream()
                .map(pm -> new PaymentDto(
                        pm.getId(), pm.getPaymentRef(), pm.getProvider(), pm.getMethod(),
                        pm.getAmount(), pm.getCurrency(), pm.getStatus(),
                        pm.getUpiId(), pm.getMaskedCardLast4(), pm.getCardBrand(), pm.getBankName(),
                        pm.getPaidAt(), pm.getCreatedAt()))
                .toList();

        return new OrderDto(
                o.getId(), o.getOrderNumber(), o.getUser().getId(),
                o.getUser().getFullName(), o.getUser().getEmail(),
                addr, o.getSubtotal(), o.getDiscountAmount(), o.getShippingFee(),
                o.getTaxAmount(), o.getTotalAmount(), o.getCouponCode(),
                o.getPaymentMethod(), o.getPaymentStatus(), o.getStatus(),
                o.getStatus().isCancellable(), o.getEstimatedDeliveryDate(), o.getNotes(),
                o.getCancellationReason(), o.getCancelledAt(),
                items, history, payments, o.getCreatedAt(), o.getUpdatedAt()
        );
    }

    public <T> PageResponse<T> toPage(Page<T> page) {
        return new PageResponse<>(
                page.getContent(), page.getNumber(), page.getSize(),
                page.getTotalElements(), page.getTotalPages(),
                page.isFirst(), page.isLast()
        );
    }

    public String toJson(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (Exception e) {
            return null;
        }
    }

    public List<String> parseList(String json) {
        if (json == null || json.isBlank()) return List.of();
        try {
            return objectMapper.readValue(json, new TypeReference<List<String>>() {});
        } catch (Exception e) {
            return List.of();
        }
    }

    public Map<String, String> parseMap(String json) {
        if (json == null || json.isBlank()) return Map.of();
        try {
            return objectMapper.readValue(json, new TypeReference<LinkedHashMap<String, String>>() {});
        } catch (Exception e) {
            return Map.of();
        }
    }

    public static BigDecimal calcShipping(BigDecimal subtotal) {
        if (subtotal.compareTo(BigDecimal.ZERO) <= 0) return BigDecimal.ZERO;
        return subtotal.compareTo(new BigDecimal("499")) >= 0 ? BigDecimal.ZERO : new BigDecimal("49.00");
    }

    public static BigDecimal calcTax(BigDecimal taxable) {
        if (taxable.compareTo(BigDecimal.ZERO) <= 0) return BigDecimal.ZERO;
        // Inclusive/display GST 18% calculation clearly separated
        return taxable.multiply(new BigDecimal("0.05")).setScale(2, java.math.RoundingMode.HALF_UP);
    }
}
