package com.shopsphere.repository;

import com.shopsphere.entity.ProductCategory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ProductCategoryRepository extends JpaRepository<ProductCategory, Long> {
    List<ProductCategory> findByActiveTrueOrderByDisplayOrderAscNameAsc();
    List<ProductCategory> findAllByOrderByDisplayOrderAscNameAsc();
    Optional<ProductCategory> findBySlug(String slug);
    boolean existsBySlug(String slug);
}
