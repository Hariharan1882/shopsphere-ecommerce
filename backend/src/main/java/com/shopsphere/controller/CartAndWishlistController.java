package com.shopsphere.controller;

import com.shopsphere.dto.Dtos.*;
import com.shopsphere.security.SecurityUtils;
import com.shopsphere.service.CartService;
import com.shopsphere.service.WishlistService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "Cart & Wishlist", description = "Shopping cart and wishlist operations")
public class CartAndWishlistController {
    private final CartService cartService;
    private final WishlistService wishlistService;

    public CartAndWishlistController(CartService cartService, WishlistService wishlistService) {
        this.cartService = cartService;
        this.wishlistService = wishlistService;
    }

    @GetMapping("/cart")
    public CartDto getCart() {
        return cartService.getCartDto(SecurityUtils.currentUserId());
    }

    @PostMapping("/cart/items")
    public CartDto addToCart(@Valid @RequestBody CartItemRequest req) {
        return cartService.addItem(SecurityUtils.currentUserId(), req);
    }

    @PatchMapping("/cart/items/{itemId}")
    public CartDto updateQty(@PathVariable Long itemId, @Valid @RequestBody UpdateCartQtyRequest req) {
        return cartService.updateQty(SecurityUtils.currentUserId(), itemId, req.quantity());
    }

    @DeleteMapping("/cart/items/{itemId}")
    public CartDto removeItem(@PathVariable Long itemId) {
        return cartService.removeItem(SecurityUtils.currentUserId(), itemId);
    }

    @DeleteMapping("/cart")
    public CartDto clearCart() {
        return cartService.clearCart(SecurityUtils.currentUserId());
    }

    @PostMapping("/cart/apply-coupon")
    public ApplyCouponResponse applyCoupon(@RequestBody Map<String, String> body) {
        String code = body.getOrDefault("code", "");
        CartDto cart = cartService.getCartDto(SecurityUtils.currentUserId());
        return cartService.validateCoupon(code, cart.subtotal());
    }

    @GetMapping("/wishlist")
    public List<ProductDto> getWishlist() {
        return wishlistService.list(SecurityUtils.currentUserId());
    }

    @PostMapping("/wishlist/{productId}/toggle")
    public List<ProductDto> toggleWishlist(@PathVariable Long productId) {
        return wishlistService.toggle(SecurityUtils.currentUserId(), productId);
    }

    @DeleteMapping("/wishlist/{productId}")
    public void removeFromWishlist(@PathVariable Long productId) {
        wishlistService.remove(SecurityUtils.currentUserId(), productId);
    }
}
