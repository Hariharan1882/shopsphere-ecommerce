package com.shopsphere.controller;

import com.shopsphere.dto.Dtos.*;
import com.shopsphere.security.SecurityUtils;
import com.shopsphere.service.OrderService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "Orders & Payments", description = "Checkout, order tracking, cancellation, and payment sandbox webhook")
public class OrderController {
    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @PostMapping("/orders/checkout")
    public ResponseEntity<OrderDto> checkout(@Valid @RequestBody CheckoutRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(orderService.checkout(SecurityUtils.currentUserId(), req));
    }

    @GetMapping("/orders")
    public PageResponse<OrderDto> myOrders(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return orderService.listUserOrders(SecurityUtils.currentUserId(), page, size);
    }

    @GetMapping("/orders/{id}")
    public OrderDto myOrderDetail(@PathVariable Long id) {
        return orderService.getUserOrder(SecurityUtils.currentUserId(), id);
    }

    @PostMapping("/orders/{id}/cancel")
    public OrderDto cancel(@PathVariable Long id, @RequestBody(required = false) CancelOrderRequest req) {
        String reason = req != null ? req.reason() : null;
        return orderService.cancelUserOrder(SecurityUtils.currentUserId(), id, reason);
    }

    @PostMapping("/payments/webhook")
    public PaymentDto webhook(@Valid @RequestBody PaymentWebhookRequest req) {
        return orderService.processWebhook(req);
    }
}
