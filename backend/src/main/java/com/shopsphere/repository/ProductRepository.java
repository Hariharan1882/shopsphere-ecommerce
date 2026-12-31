package com.shopsphere.repository;

import com.shopsphere.entity.Product;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface ProductRepository extends JpaRepository<Product, Long>, JpaSpecificationExecutor<Product> {
    Optional<Product> findBySlug(String slug);
    Optional<Product> findBySku(String sku);
    boolean existsBySku(String sku);
    boolean existsBySlug(String slug);
    long countByActiveTrue();
    long countByCategoryIdAndActiveTrue(Long categoryId);
    long countByStockQuantityLessThanEqualAndActiveTrue(int threshold);

    List<Product> findTop16ByActiveTrueAndIsFeaturedTrueOrderByRatingAvgDesc();
    List<Product> findTop16ByActiveTrueAndIsFlashDealTrueOrderByDiscountPercentDesc();
    List<Product> findTop12ByActiveTrueAndCategoryIdAndIdNotOrderByRatingAvgDesc(Long categoryId, Long excludeId);
    Page<Product> findByActiveTrueOrderByCreatedAtDesc(Pageable pageable);

    @Query("SELECT DISTINCT p.brand FROM Product p WHERE p.active = true ORDER BY p.brand ASC")
    List<String> findDistinctActiveBrands();
}
