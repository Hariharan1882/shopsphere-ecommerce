package com.shopsphere.service;

import com.shopsphere.dto.Dtos.*;
import com.shopsphere.entity.*;
import com.shopsphere.exception.ApiException;
import com.shopsphere.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.OffsetDateTime;
import java.util.List;

@Service
public class CartService {
    private final CartRepository cartRepo;
    private final ProductRepository productRepo;
    private final UserRepository userRepo;
    private final CouponRepository couponRepo;

    public CartService(CartRepository cartRepo, ProductRepository productRepo,
                       UserRepository userRepo, CouponRepository couponRepo) {
        this.cartRepo = cartRepo;
        this.productRepo = productRepo;
        this.userRepo = userRepo;
        this.couponRepo = couponRepo;
    }

    @Transactional
    public Cart getOrCreateCart(Long userId) {
        return cartRepo.findByUserId(userId).orElseGet(() -> {
            User u = userRepo.findById(userId).orElseThrow(() -> ApiException.notFound("User not found"));
            Cart c = new Cart();
            c.setUser(u);
            return cartRepo.save(c);
        });
    }

    @Transactional
    public CartDto getCartDto(Long userId) {
        return buildCartDto(getOrCreateCart(userId));
    }

    @Transactional
    public CartDto addItem(Long userId, CartItemRequest req) {
        Cart cart = getOrCreateCart(userId);
        Product product = productRepo.findById(req.productId())
                .orElseThrow(() -> ApiException.notFound("Product not found"));
        if (!product.isActive()) {
            throw ApiException.badRequest("This product is currently unavailable");
        }
        int available = product.getAvailableStock();
        CartItem existing = cart.getItems().stream()
                .filter(ci -> ci.getProduct().getId().equals(product.getId()))
                .findFirst().orElse(null);

        int desiredQty = (existing != null ? existing.getQuantity() : 0) + req.quantity();
        if (desiredQty > available) {
            throw ApiException.badRequest("Only " + available + " units available in stock for " + product.getName());
        }
        if (desiredQty > 20) {
            throw ApiException.badRequest("Maximum 20 units per product allowed in a single order");
        }

        if (existing != null) {
            existing.setQuantity(desiredQty);
            existing.setUnitPriceSnapshot(product.getPrice());
        } else {
            CartItem item = new CartItem();
            item.setCart(cart);
            item.setProduct(product);
            item.setQuantity(req.quantity());
            item.setUnitPriceSnapshot(product.getPrice());
            cart.getItems().add(item);
        }
        return buildCartDto(cartRepo.save(cart));
    }

    @Transactional
    public CartDto updateQty(Long userId, Long itemId, int quantity) {
        Cart cart = getOrCreateCart(userId);
        CartItem item = cart.getItems().stream()
                .filter(ci -> ci.getId().equals(itemId))
                .findFirst()
                .orElseThrow(() -> ApiException.notFound("Cart item not found"));
        int available = item.getProduct().getAvailableStock();
        if (quantity > available) {
            throw ApiException.badRequest("Only " + available + " units available in stock");
        }
        item.setQuantity(quantity);
        item.setUnitPriceSnapshot(item.getProduct().getPrice());
        return buildCartDto(cartRepo.save(cart));
    }

    @Transactional
    public CartDto removeItem(Long userId, Long itemId) {
        Cart cart = getOrCreateCart(userId);
        cart.getItems().removeIf(ci -> ci.getId().equals(itemId));
        return buildCartDto(cartRepo.save(cart));
    }

    @Transactional
    public CartDto clearCart(Long userId) {
        Cart cart = getOrCreateCart(userId);
        cart.getItems().clear();
        return buildCartDto(cartRepo.save(cart));
    }

    public ApplyCouponResponse validateCoupon(String code, BigDecimal subtotal) {
        Coupon c = couponRepo.findByCodeIgnoreCaseAndActiveTrue(code.trim())
                .orElseThrow(() -> ApiException.badRequest("Invalid or expired coupon code"));
        if (c.getExpiresAt().isBefore(OffsetDateTime.now())) {
            throw ApiException.badRequest("This coupon has expired");
        }
        if (subtotal.compareTo(c.getMinOrderAmount()) < 0) {
            throw ApiException.badRequest("Minimum order value of ₹" + c.getMinOrderAmount().setScale(0, RoundingMode.HALF_UP)
                    + " required for code " + c.getCode());
        }
        BigDecimal discount = computeCouponDiscount(c, subtotal);
        BigDecimal shipping = DtoMapper.calcShipping(subtotal);
        BigDecimal taxable = subtotal.subtract(discount).max(BigDecimal.ZERO);
        BigDecimal tax = DtoMapper.calcTax(taxable);
        return new ApplyCouponResponse(c.getCode(), c.getDescription(), discount, taxable.add(shipping).add(tax));
    }

    public BigDecimal computeCouponDiscount(Coupon c, BigDecimal subtotal) {
        BigDecimal disc;
        if ("PERCENT".equalsIgnoreCase(c.getDiscountType())) {
            disc = subtotal.multiply(c.getDiscountValue())
                    .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
            if (c.getMaxDiscount().compareTo(BigDecimal.ZERO) > 0) {
                disc = disc.min(c.getMaxDiscount());
            }
        } else {
            disc = c.getDiscountValue();
        }
        return disc.min(subtotal).setScale(2, RoundingMode.HALF_UP);
    }

    public CartDto buildCartDto(Cart cart) {
        List<CartItemDto> items = cart.getItems().stream().map(ci -> {
            Product p = ci.getProduct();
            String primaryImg = p.getImages().stream()
                    .filter(ProductImage::isPrimary)
                    .map(ProductImage::getImageUrl)
                    .findFirst()
                    .orElse(p.getImages().isEmpty() ? null : p.getImages().get(0).getImageUrl());
            BigDecimal lineTotal = p.getPrice().multiply(BigDecimal.valueOf(ci.getQuantity()));
            BigDecimal lineMrp = p.getMrp().multiply(BigDecimal.valueOf(ci.getQuantity()));
            return new CartItemDto(
                    ci.getId(), p.getId(), p.getName(), p.getSlug(), p.getBrand(), primaryImg,
                    p.getPrice(), p.getMrp(), p.getDiscountPercent(),
                    ci.getQuantity(), p.getAvailableStock(), lineTotal, lineMrp.subtract(lineTotal).max(BigDecimal.ZERO)
            );
        }).toList();

        int totalItems = items.stream().mapToInt(CartItemDto::quantity).sum();
        BigDecimal subtotal = items.stream().map(CartItemDto::lineTotal).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalMrp = items.stream()
                .map(i -> i.mrp().multiply(BigDecimal.valueOf(i.quantity())))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal savings = totalMrp.subtract(subtotal).max(BigDecimal.ZERO);
        BigDecimal shipping = DtoMapper.calcShipping(subtotal);
        BigDecimal tax = DtoMapper.calcTax(subtotal);
        BigDecimal grandTotal = subtotal.add(shipping).add(tax);

        return new CartDto(cart.getId(), items, totalItems, subtotal, totalMrp, savings, shipping, tax, grandTotal);
    }
}
