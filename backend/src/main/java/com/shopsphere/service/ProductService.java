package com.shopsphere.service;

import com.shopsphere.dto.Dtos.*;
import com.shopsphere.entity.*;
import com.shopsphere.exception.ApiException;
import com.shopsphere.repository.*;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;

@Service
public class ProductService {
    private final ProductRepository productRepo;
    private final ProductCategoryRepository categoryRepo;
    private final ProductReviewRepository reviewRepo;
    private final UserRepository userRepo;
    private final OrderRepository orderRepo;
    private final DtoMapper mapper;

    public ProductService(ProductRepository productRepo,
                          ProductCategoryRepository categoryRepo,
                          ProductReviewRepository reviewRepo,
                          UserRepository userRepo,
                          OrderRepository orderRepo,
                          DtoMapper mapper) {
        this.productRepo = productRepo;
        this.categoryRepo = categoryRepo;
        this.reviewRepo = reviewRepo;
        this.userRepo = userRepo;
        this.orderRepo = orderRepo;
        this.mapper = mapper;
    }

    public PageResponse<ProductDto> search(
            String q, String categorySlug, String brand,
            BigDecimal minPrice, BigDecimal maxPrice,
            BigDecimal minRating, Integer minDiscount,
            Boolean inStock, Boolean featured, Boolean flashDeal,
            Boolean includeInactive, String sortBy, int page, int size) {

        Sort sort = switch (sortBy != null ? sortBy : "popular") {
            case "price_asc" -> Sort.by(Sort.Direction.ASC, "price");
            case "price_desc" -> Sort.by(Sort.Direction.DESC, "price");
            case "rating" -> Sort.by(Sort.Direction.DESC, "ratingAvg").and(Sort.by(Sort.Direction.DESC, "reviewCount"));
            case "discount" -> Sort.by(Sort.Direction.DESC, "discountPercent");
            case "newest" -> Sort.by(Sort.Direction.DESC, "createdAt");
            default -> Sort.by(Sort.Direction.DESC, "isFeatured").and(Sort.by(Sort.Direction.DESC, "reviewCount"));
        };

        int safePage = Math.max(0, page);
        int safeSize = Math.min(60, Math.max(1, size));
        Pageable pageable = PageRequest.of(safePage, safeSize, sort);

        Specification<Product> spec = (root, query, cb) -> {
            List<Predicate> preds = new ArrayList<>();
            if (includeInactive == null || !includeInactive) {
                preds.add(cb.isTrue(root.get("active")));
            }
            if (q != null && !q.isBlank()) {
                String pattern = "%" + q.trim().toLowerCase() + "%";
                preds.add(cb.or(
                        cb.like(cb.lower(root.get("name")), pattern),
                        cb.like(cb.lower(root.get("brand")), pattern),
                        cb.like(cb.lower(root.get("shortDescription")), pattern),
                        cb.like(cb.lower(root.get("sku")), pattern),
                        cb.like(cb.lower(root.get("category").get("name")), pattern)
                ));
            }
            if (categorySlug != null && !categorySlug.isBlank() && !"all".equalsIgnoreCase(categorySlug)) {
                preds.add(cb.equal(root.get("category").get("slug"), categorySlug.trim()));
            }
            if (brand != null && !brand.isBlank()) {
                preds.add(cb.equal(cb.lower(root.get("brand")), brand.trim().toLowerCase()));
            }
            if (minPrice != null) {
                preds.add(cb.greaterThanOrEqualTo(root.get("price"), minPrice));
            }
            if (maxPrice != null) {
                preds.add(cb.lessThanOrEqualTo(root.get("price"), maxPrice));
            }
            if (minRating != null) {
                preds.add(cb.greaterThanOrEqualTo(root.get("ratingAvg"), minRating));
            }
            if (minDiscount != null) {
                preds.add(cb.greaterThanOrEqualTo(root.get("discountPercent"), minDiscount));
            }
            if (Boolean.TRUE.equals(inStock)) {
                preds.add(cb.greaterThan(root.get("stockQuantity"), root.get("reservedQuantity")));
            }
            if (Boolean.TRUE.equals(featured)) {
                preds.add(cb.isTrue(root.get("isFeatured")));
            }
            if (Boolean.TRUE.equals(flashDeal)) {
                preds.add(cb.isTrue(root.get("isFlashDeal")));
            }
            return cb.and(preds.toArray(new Predicate[0]));
        };

        Page<ProductDto> result = productRepo.findAll(spec, pageable).map(mapper::toProductDto);
        return mapper.toPage(result);
    }

    public ProductDto getBySlug(String slug) {
        Product p = productRepo.findBySlug(slug)
                .orElseThrow(() -> ApiException.notFound("Product not found"));
        return mapper.toProductDto(p);
    }

    public ProductDto getById(Long id) {
        Product p = productRepo.findById(id)
                .orElseThrow(() -> ApiException.notFound("Product not found"));
        return mapper.toProductDto(p);
    }

    public List<ProductDto> getFeatured() {
        return productRepo.findTop16ByActiveTrueAndIsFeaturedTrueOrderByRatingAvgDesc()
                .stream().map(mapper::toProductDto).toList();
    }

    public List<ProductDto> getFlashDeals() {
        return productRepo.findTop16ByActiveTrueAndIsFlashDealTrueOrderByDiscountPercentDesc()
                .stream().map(mapper::toProductDto).toList();
    }

    public List<ProductDto> getRelated(Long productId) {
        Product p = productRepo.findById(productId)
                .orElseThrow(() -> ApiException.notFound("Product not found"));
        return productRepo.findTop12ByActiveTrueAndCategoryIdAndIdNotOrderByRatingAvgDesc(
                p.getCategory().getId(), productId).stream().map(mapper::toProductDto).toList();
    }

    public List<String> getBrands() {
        return productRepo.findDistinctActiveBrands();
    }

    public List<ReviewDto> getReviews(Long productId) {
        return reviewRepo.findByProductIdOrderByCreatedAtDesc(productId).stream()
                .map(r -> new ReviewDto(r.getId(), r.getUser().getId(), r.getUser().getFullName(),
                        r.getRating(), r.getTitle(), r.getComment(), r.isVerifiedPurchase(), r.getCreatedAt()))
                .toList();
    }

    @Transactional
    public ReviewDto addReview(Long userId, Long productId, ReviewRequest req) {
        Product p = productRepo.findById(productId)
                .orElseThrow(() -> ApiException.notFound("Product not found"));
        User u = userRepo.findById(userId)
                .orElseThrow(() -> ApiException.notFound("User not found"));
        boolean verified = orderRepo.countValidOrdersByUser(userId) > 0;

        ProductReview r = new ProductReview();
        r.setProduct(p);
        r.setUser(u);
        r.setRating(req.rating());
        r.setTitle(req.title().trim());
        r.setComment(req.comment().trim());
        r.setVerifiedPurchase(verified);
        r = reviewRepo.save(r);

        // Update weighted average rating
        int newCount = p.getReviewCount() + 1;
        BigDecimal total = p.getRatingAvg().multiply(BigDecimal.valueOf(p.getReviewCount()))
                .add(BigDecimal.valueOf(req.rating()));
        p.setRatingAvg(total.divide(BigDecimal.valueOf(newCount), 2, RoundingMode.HALF_UP));
        p.setReviewCount(newCount);
        productRepo.save(p);

        return new ReviewDto(r.getId(), u.getId(), u.getFullName(), r.getRating(),
                r.getTitle(), r.getComment(), r.isVerifiedPurchase(), r.getCreatedAt());
    }

    @Transactional
    public ProductDto create(ProductRequest req) {
        if (productRepo.existsBySku(req.sku().trim())) {
            throw ApiException.conflict("Product SKU already exists: " + req.sku());
        }
        if (req.mrp().compareTo(req.price()) < 0) {
            throw ApiException.badRequest("MRP must be greater than or equal to selling price");
        }
        ProductCategory cat = categoryRepo.findById(req.categoryId())
                .orElseThrow(() -> ApiException.notFound("Category not found"));
        Product p = new Product();
        String baseSlug = CategoryService.slugify(req.name());
        String slug = productRepo.existsBySlug(baseSlug) ? baseSlug + "-" + System.currentTimeMillis() % 10000 : baseSlug;
        p.setSlug(slug);
        applyFields(p, cat, req);
        p = productRepo.save(p);
        syncImages(p, req.imageUrls());
        return mapper.toProductDto(productRepo.save(p));
    }

    @Transactional
    public ProductDto update(Long id, ProductRequest req) {
        Product p = productRepo.findById(id)
                .orElseThrow(() -> ApiException.notFound("Product not found"));
        if (!p.getSku().equals(req.sku().trim()) && productRepo.existsBySku(req.sku().trim())) {
            throw ApiException.conflict("Product SKU already exists: " + req.sku());
        }
        if (req.mrp().compareTo(req.price()) < 0) {
            throw ApiException.badRequest("MRP must be greater than or equal to selling price");
        }
        ProductCategory cat = categoryRepo.findById(req.categoryId())
                .orElseThrow(() -> ApiException.notFound("Category not found"));
        applyFields(p, cat, req);
        if (req.imageUrls() != null && !req.imageUrls().isEmpty()) {
            p.getImages().clear();
            syncImages(p, req.imageUrls());
        }
        return mapper.toProductDto(productRepo.save(p));
    }

    @Transactional
    public void delete(Long id) {
        Product p = productRepo.findById(id)
                .orElseThrow(() -> ApiException.notFound("Product not found"));
        p.setActive(false); // Soft-delete preserves order item history integrity
        productRepo.save(p);
    }

    private void applyFields(Product p, ProductCategory cat, ProductRequest req) {
        p.setCategory(cat);
        p.setSku(req.sku().trim());
        p.setName(req.name().trim());
        p.setBrand(req.brand().trim());
        p.setShortDescription(req.shortDescription());
        p.setDescription(req.description().trim());
        p.setPrice(req.price().setScale(2, RoundingMode.HALF_UP));
        p.setMrp(req.mrp().setScale(2, RoundingMode.HALF_UP));
        int disc = req.discountPercent() != null ? req.discountPercent()
                : req.mrp().compareTo(BigDecimal.ZERO) > 0
                ? req.mrp().subtract(req.price()).multiply(BigDecimal.valueOf(100))
                .divide(req.mrp(), 0, RoundingMode.HALF_UP).intValue()
                : 0;
        p.setDiscountPercent(Math.max(0, Math.min(95, disc)));
        p.setStockQuantity(req.stockQuantity());
        p.setBadge(req.badge());
        p.setHighlights(req.highlights() != null ? mapper.toJson(req.highlights()) : "[]");
        p.setSpecs(req.specs() != null ? mapper.toJson(req.specs()) : "{}");
        p.setWarrantyInfo(req.warrantyInfo());
        p.setReturnPolicy(req.returnPolicy());
        p.setFeatured(req.isFeatured());
        p.setFlashDeal(req.isFlashDeal());
        p.setActive(req.active());
    }

    private void syncImages(Product p, List<String> urls) {
        if (urls == null || urls.isEmpty()) return;
        int idx = 0;
        for (String url : urls) {
            if (url == null || url.isBlank()) continue;
            ProductImage img = new ProductImage();
            img.setProduct(p);
            img.setImageUrl(url.trim());
            img.setAltText(p.getName() + " image " + (idx + 1));
            img.setPrimary(idx == 0);
            img.setSortOrder(idx++);
            p.getImages().add(img);
        }
    }
}
