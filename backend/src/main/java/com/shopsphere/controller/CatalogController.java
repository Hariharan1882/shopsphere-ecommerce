package com.shopsphere.controller;

import com.shopsphere.dto.Dtos.*;
import com.shopsphere.repository.CouponRepository;
import com.shopsphere.security.SecurityUtils;
import com.shopsphere.service.CategoryService;
import com.shopsphere.service.ProductService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "Catalog", description = "Products, categories, search, filters, coupons, and reviews")
public class CatalogController {
    private final CategoryService categoryService;
    private final ProductService productService;
    private final CouponRepository couponRepo;

    public CatalogController(CategoryService categoryService, ProductService productService, CouponRepository couponRepo) {
        this.categoryService = categoryService;
        this.productService = productService;
        this.couponRepo = couponRepo;
    }

    @GetMapping("/categories")
    public List<CategoryDto> listCategories() {
        return categoryService.listActive();
    }

    @GetMapping("/categories/{slug}")
    public CategoryDto getCategory(@PathVariable String slug) {
        return categoryService.getBySlug(slug);
    }

    @GetMapping("/products")
    public PageResponse<ProductDto> searchProducts(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String brand,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false) BigDecimal minRating,
            @RequestParam(required = false) Integer minDiscount,
            @RequestParam(required = false) Boolean inStock,
            @RequestParam(required = false) Boolean featured,
            @RequestParam(required = false) Boolean flashDeal,
            @RequestParam(defaultValue = "popular") String sortBy,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return productService.search(q, category, brand, minPrice, maxPrice,
                minRating, minDiscount, inStock, featured, flashDeal, false, sortBy, page, size);
    }

    @GetMapping("/products/featured")
    public List<ProductDto> featured() {
        return productService.getFeatured();
    }

    @GetMapping("/products/flash-deals")
    public List<ProductDto> flashDeals() {
        return productService.getFlashDeals();
    }

    @GetMapping("/products/brands")
    public List<String> brands() {
        return productService.getBrands();
    }

    @GetMapping("/products/{slug}")
    public ProductDto getBySlug(@PathVariable String slug) {
        return productService.getBySlug(slug);
    }

    @GetMapping("/products/{id}/related")
    public List<ProductDto> related(@PathVariable Long id) {
        return productService.getRelated(id);
    }

    @GetMapping("/products/{id}/reviews")
    public List<ReviewDto> reviews(@PathVariable Long id) {
        return productService.getReviews(id);
    }

    @PostMapping("/products/{id}/reviews")
    public ResponseEntity<ReviewDto> addReview(@PathVariable Long id, @Valid @RequestBody ReviewRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(productService.addReview(SecurityUtils.currentUserId(), id, req));
    }

    @GetMapping("/coupons")
    public List<CouponDto> activeCoupons() {
        return couponRepo.findByActiveTrueOrderByMinOrderAmountAsc().stream()
                .map(c -> new CouponDto(c.getId(), c.getCode(), c.getDescription(),
                        c.getDiscountType(), c.getDiscountValue(), c.getMinOrderAmount(), c.getMaxDiscount()))
                .toList();
    }
}
