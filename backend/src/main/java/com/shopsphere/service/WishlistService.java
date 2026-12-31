package com.shopsphere.service;

import com.shopsphere.dto.Dtos.ProductDto;
import com.shopsphere.entity.Product;
import com.shopsphere.entity.User;
import com.shopsphere.entity.Wishlist;
import com.shopsphere.entity.WishlistItem;
import com.shopsphere.exception.ApiException;
import com.shopsphere.repository.ProductRepository;
import com.shopsphere.repository.UserRepository;
import com.shopsphere.repository.WishlistRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class WishlistService {
    private final WishlistRepository wishlistRepo;
    private final ProductRepository productRepo;
    private final UserRepository userRepo;
    private final DtoMapper mapper;

    public WishlistService(WishlistRepository wishlistRepo, ProductRepository productRepo,
                           UserRepository userRepo, DtoMapper mapper) {
        this.wishlistRepo = wishlistRepo;
        this.productRepo = productRepo;
        this.userRepo = userRepo;
        this.mapper = mapper;
    }

    @Transactional
    public Wishlist getOrCreate(Long userId) {
        return wishlistRepo.findByUserId(userId).orElseGet(() -> {
            User u = userRepo.findById(userId).orElseThrow(() -> ApiException.notFound("User not found"));
            Wishlist w = new Wishlist();
            w.setUser(u);
            return wishlistRepo.save(w);
        });
    }

    @Transactional
    public List<ProductDto> list(Long userId) {
        return getOrCreate(userId).getItems().stream()
                .map(wi -> mapper.toProductDto(wi.getProduct()))
                .toList();
    }

    @Transactional
    public List<ProductDto> toggle(Long userId, Long productId) {
        Wishlist w = getOrCreate(userId);
        boolean removed = w.getItems().removeIf(wi -> wi.getProduct().getId().equals(productId));
        if (!removed) {
            Product p = productRepo.findById(productId)
                    .orElseThrow(() -> ApiException.notFound("Product not found"));
            WishlistItem wi = new WishlistItem();
            wi.setWishlist(w);
            wi.setProduct(p);
            w.getItems().add(wi);
        }
        wishlistRepo.save(w);
        return list(userId);
    }

    @Transactional
    public void remove(Long userId, Long productId) {
        Wishlist w = getOrCreate(userId);
        w.getItems().removeIf(wi -> wi.getProduct().getId().equals(productId));
        wishlistRepo.save(w);
    }
}
