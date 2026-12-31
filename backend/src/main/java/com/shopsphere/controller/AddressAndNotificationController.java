package com.shopsphere.controller;

import com.shopsphere.dto.Dtos.*;
import com.shopsphere.security.SecurityUtils;
import com.shopsphere.service.AddressService;
import com.shopsphere.service.NotificationService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "Account", description = "Delivery addresses and user notifications")
public class AddressAndNotificationController {
    private final AddressService addressService;
    private final NotificationService notificationService;

    public AddressAndNotificationController(AddressService addressService, NotificationService notificationService) {
        this.addressService = addressService;
        this.notificationService = notificationService;
    }

    @GetMapping("/addresses")
    public List<AddressDto> listAddresses() {
        return addressService.list(SecurityUtils.currentUserId());
    }

    @PostMapping("/addresses")
    public ResponseEntity<AddressDto> createAddress(@Valid @RequestBody AddressRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(addressService.create(SecurityUtils.currentUserId(), req));
    }

    @PutMapping("/addresses/{id}")
    public AddressDto updateAddress(@PathVariable Long id, @Valid @RequestBody AddressRequest req) {
        return addressService.update(SecurityUtils.currentUserId(), id, req);
    }

    @DeleteMapping("/addresses/{id}")
    public ResponseEntity<Void> deleteAddress(@PathVariable Long id) {
        addressService.delete(SecurityUtils.currentUserId(), id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/notifications")
    public List<NotificationDto> listNotifications() {
        return notificationService.listForUser(SecurityUtils.currentUserId());
    }

    @GetMapping("/notifications/unread-count")
    public Map<String, Long> unreadCount() {
        return Map.of("count", notificationService.unreadCount(SecurityUtils.currentUserId()));
    }

    @PatchMapping("/notifications/{id}/read")
    public ResponseEntity<Void> markRead(@PathVariable Long id) {
        notificationService.markRead(SecurityUtils.currentUserId(), id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/notifications/read-all")
    public ResponseEntity<Void> markAllRead() {
        notificationService.markAllRead(SecurityUtils.currentUserId());
        return ResponseEntity.noContent().build();
    }
}
