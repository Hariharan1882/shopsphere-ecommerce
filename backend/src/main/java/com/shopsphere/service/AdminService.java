package com.shopsphere.service;

import com.shopsphere.dto.Dtos.*;
import com.shopsphere.entity.*;
import com.shopsphere.repository.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
public class AdminService {
    private final OrderRepository orderRepo;
    private final ProductRepository productRepo;
    private final UserRepository userRepo;
    private final PaymentRepository paymentRepo;
    private final DtoMapper mapper;

    public AdminService(OrderRepository orderRepo, ProductRepository productRepo,
                        UserRepository userRepo, PaymentRepository paymentRepo, DtoMapper mapper) {
        this.orderRepo = orderRepo;
        this.productRepo = productRepo;
        this.userRepo = userRepo;
        this.paymentRepo = paymentRepo;
        this.mapper = mapper;
    }

    @Transactional(readOnly = true)
    public AdminDashboardDto getDashboard() {
        BigDecimal totalRevenue = orderRepo.sumTotalRevenue();
        long totalOrders = orderRepo.count();
        long pendingOrders = orderRepo.countByStatus(OrderStatus.PENDING)
                + orderRepo.countByStatus(OrderStatus.CONFIRMED)
                + orderRepo.countByStatus(OrderStatus.PACKED);
        long deliveredOrders = orderRepo.countByStatus(OrderStatus.DELIVERED);
        long cancelledOrders = orderRepo.countByStatus(OrderStatus.CANCELLED);
        long totalProducts = productRepo.countByActiveTrue();
        long lowStockProducts = productRepo.countByStockQuantityLessThanEqualAndActiveTrue(12);
        long totalCustomers = userRepo.countByRole(UserRole.CUSTOMER);

        List<Order> allOrders = orderRepo.findAllByOrderByCreatedAtDesc();

        // Revenue trend grouped by day
        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("dd MMM");
        Map<String, BigDecimal> dayRev = new LinkedHashMap<>();
        Map<String, Long> dayCnt = new LinkedHashMap<>();
        Map<String, BigDecimal> catRev = new LinkedHashMap<>();
        Map<String, Long> catUnits = new LinkedHashMap<>();

        for (Order o : allOrders) {
            if (o.getStatus() == OrderStatus.CANCELLED) continue;
            String label = o.getCreatedAt().format(fmt);
            dayRev.merge(label, o.getTotalAmount(), BigDecimal::add);
            dayCnt.merge(label, 1L, Long::sum);
            for (OrderItem oi : o.getItems()) {
                String catName = oi.getProduct().getCategory().getName();
                catRev.merge(catName, oi.getLineTotal(), BigDecimal::add);
                catUnits.merge(catName, (long) oi.getQuantity(), Long::sum);
            }
        }

        List<RevenuePointDto> trend = new ArrayList<>();
        List<String> keys = new ArrayList<>(dayRev.keySet());
        Collections.reverse(keys);
        for (String k : keys) {
            trend.add(new RevenuePointDto(k, dayRev.get(k), dayCnt.get(k)));
        }

        List<CategorySalesDto> categorySales = catRev.entrySet().stream()
                .sorted((a, b) -> b.getValue().compareTo(a.getValue()))
                .limit(8)
                .map(e -> new CategorySalesDto(e.getKey(), e.getValue(), catUnits.getOrDefault(e.getKey(), 0L)))
                .toList();

        List<OrderDto> recent = orderRepo.findTop10ByOrderByCreatedAtDesc().stream()
                .map(mapper::toOrderDto).toList();

        return new AdminDashboardDto(totalRevenue, totalOrders, pendingOrders, deliveredOrders,
                cancelledOrders, totalProducts, lowStockProducts, totalCustomers,
                trend, categorySales, recent);
    }

    @Transactional(readOnly = true)
    public PageResponse<OrderDto> listOrders(OrderStatus status, int page, int size) {
        PageRequest pr = PageRequest.of(Math.max(0, page), Math.min(50, Math.max(1, size)));
        Page<Order> p = (status != null)
                ? orderRepo.findByStatusOrderByCreatedAtDesc(status, pr)
                : orderRepo.findAllByOrderByCreatedAtDesc(pr);
        return mapper.toPage(p.map(mapper::toOrderDto));
    }

    @Transactional(readOnly = true)
    public PageResponse<UserDto> listCustomers(String q, int page, int size) {
        PageRequest pr = PageRequest.of(Math.max(0, page), Math.min(50, Math.max(1, size)));
        Page<User> p = (q != null && !q.isBlank())
                ? userRepo.findByFullNameContainingIgnoreCaseOrEmailContainingIgnoreCase(q.trim(), q.trim(), pr)
                : userRepo.findAll(pr);
        return mapper.toPage(p.map(mapper::toUserDto));
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminPaymentRowDto> listPayments(int page, int size) {
        PageRequest pr = PageRequest.of(Math.max(0, page), Math.min(50, Math.max(1, size)));
        Page<AdminPaymentRowDto> p = paymentRepo.findAllByOrderByCreatedAtDesc(pr)
                .map(pm -> new AdminPaymentRowDto(
                        pm.getId(), pm.getOrder().getId(), pm.getOrder().getOrderNumber(),
                        pm.getOrder().getUser().getFullName(), pm.getPaymentRef(),
                        pm.getProvider(), pm.getMethod(), pm.getAmount(), pm.getStatus(),
                        pm.getUpiId(), pm.getMaskedCardLast4(), pm.getCardBrand(),
                        pm.getPaidAt(), pm.getCreatedAt()));
        return mapper.toPage(p);
    }

    @Transactional(readOnly = true)
    public String exportOrdersCsv() {
        List<Order> orders = orderRepo.findAllByOrderByCreatedAtDesc();
        StringBuilder sb = new StringBuilder();
        sb.append("Order Number,Date,Customer,Email,Items,Payment Method,Payment Status,Order Status,Subtotal,Discount,Shipping,Tax,Total\n");
        for (Order o : orders) {
            sb.append(csv(o.getOrderNumber())).append(',')
              .append(csv(o.getCreatedAt().toLocalDate().toString())).append(',')
              .append(csv(o.getUser().getFullName())).append(',')
              .append(csv(o.getUser().getEmail())).append(',')
              .append(o.getItems().stream().mapToInt(OrderItem::getQuantity).sum()).append(',')
              .append(csv(o.getPaymentMethod().name())).append(',')
              .append(csv(o.getPaymentStatus().name())).append(',')
              .append(csv(o.getStatus().name())).append(',')
              .append(o.getSubtotal()).append(',')
              .append(o.getDiscountAmount()).append(',')
              .append(o.getShippingFee()).append(',')
              .append(o.getTaxAmount()).append(',')
              .append(o.getTotalAmount()).append('\n');
        }
        return sb.toString();
    }

    private String csv(String v) {
        if (v == null) return "";
        return "\"" + v.replace("\"", "\"\"") + "\"";
    }
}
