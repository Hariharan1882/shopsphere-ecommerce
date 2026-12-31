package com.shopsphere.service;

import com.shopsphere.dto.Dtos.CategoryDto;
import com.shopsphere.dto.Dtos.CategoryRequest;
import com.shopsphere.entity.ProductCategory;
import com.shopsphere.exception.ApiException;
import com.shopsphere.repository.ProductCategoryRepository;
import com.shopsphere.repository.ProductRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class CategoryService {
    private final ProductCategoryRepository categoryRepo;
    private final ProductRepository productRepo;
    private final DtoMapper mapper;

    public CategoryService(ProductCategoryRepository categoryRepo, ProductRepository productRepo, DtoMapper mapper) {
        this.categoryRepo = categoryRepo;
        this.productRepo = productRepo;
        this.mapper = mapper;
    }

    public List<CategoryDto> listActive() {
        return categoryRepo.findByActiveTrueOrderByDisplayOrderAscNameAsc().stream()
                .map(c -> mapper.toCategoryDto(c, productRepo.countByCategoryIdAndActiveTrue(c.getId())))
                .toList();
    }

    public List<CategoryDto> listAll() {
        return categoryRepo.findAllByOrderByDisplayOrderAscNameAsc().stream()
                .map(c -> mapper.toCategoryDto(c, productRepo.countByCategoryIdAndActiveTrue(c.getId())))
                .toList();
    }

    public CategoryDto getBySlug(String slug) {
        ProductCategory c = categoryRepo.findBySlug(slug)
                .orElseThrow(() -> ApiException.notFound("Category not found"));
        return mapper.toCategoryDto(c, productRepo.countByCategoryIdAndActiveTrue(c.getId()));
    }

    @Transactional
    public CategoryDto create(CategoryRequest req) {
        String slug = (req.slug() != null && !req.slug().isBlank()) ? req.slug() : slugify(req.name());
        if (categoryRepo.existsBySlug(slug)) {
            throw ApiException.conflict("Category slug already exists: " + slug);
        }
        ProductCategory c = new ProductCategory();
        apply(c, req, slug);
        c = categoryRepo.save(c);
        return mapper.toCategoryDto(c, 0);
    }

    @Transactional
    public CategoryDto update(Long id, CategoryRequest req) {
        ProductCategory c = categoryRepo.findById(id)
                .orElseThrow(() -> ApiException.notFound("Category not found"));
        String slug = (req.slug() != null && !req.slug().isBlank()) ? req.slug() : slugify(req.name());
        if (!slug.equals(c.getSlug()) && categoryRepo.existsBySlug(slug)) {
            throw ApiException.conflict("Category slug already exists: " + slug);
        }
        apply(c, req, slug);
        c = categoryRepo.save(c);
        return mapper.toCategoryDto(c, productRepo.countByCategoryIdAndActiveTrue(c.getId()));
    }

    @Transactional
    public void delete(Long id) {
        ProductCategory c = categoryRepo.findById(id)
                .orElseThrow(() -> ApiException.notFound("Category not found"));
        long count = productRepo.countByCategoryIdAndActiveTrue(id);
        if (count > 0) {
            throw ApiException.conflict("Cannot delete category containing " + count + " active products");
        }
        categoryRepo.delete(c);
    }

    private void apply(ProductCategory c, CategoryRequest req, String slug) {
        c.setName(req.name().trim());
        c.setSlug(slug);
        c.setDescription(req.description());
        c.setIconName(req.iconName());
        c.setImageUrl(req.imageUrl());
        c.setDisplayOrder(req.displayOrder());
        c.setActive(req.active());
    }

    public static String slugify(String s) {
        return s.toLowerCase().replaceAll("[^a-z0-9]+", "-").replaceAll("^-|-$", "");
    }
}
