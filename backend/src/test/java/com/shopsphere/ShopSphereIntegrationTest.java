package com.shopsphere;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.shopsphere.entity.User;
import com.shopsphere.entity.UserRole;
import com.shopsphere.repository.UserRepository;
import com.shopsphere.service.OrderService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class ShopSphereIntegrationTest {

    @Autowired private MockMvc mvc;
    @Autowired private ObjectMapper om;
    @Autowired private UserRepository userRepo;
    @Autowired private PasswordEncoder passwordEncoder;

    @Value("${app.payment.webhook-secret}")
    private String webhookSecret;

    private String adminToken;
    private String customerToken;
    private Long categoryId;
    private Long productId;
    private Long addressId;

    @BeforeEach
    void setUp() throws Exception {
        // Create Admin user
        User admin = new User();
        admin.setFullName("Test Admin");
        admin.setEmail("admin.test@shopsphere.com");
        admin.setPasswordHash(passwordEncoder.encode("Admin@123"));
        admin.setRole(UserRole.ADMIN);
        userRepo.save(admin);

        adminToken = login("admin.test@shopsphere.com", "Admin@123");

        // Register Customer user via API
        MvcResult reg = mvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of(
                                "fullName", "Test Shopper",
                                "email", "shopper.test@shopsphere.com",
                                "password", "Shop@123",
                                "phone", "9876543210"))))
                .andExpect(status().isCreated())
                .andReturn();
        customerToken = om.readTree(reg.getResponse().getContentAsString()).get("token").asText();

        // Create Category as Admin
        MvcResult catRes = mvc.perform(post("/api/v1/admin/categories")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of(
                                "name", "Electronics",
                                "slug", "electronics",
                                "description", "Gadgets and tech",
                                "displayOrder", 1,
                                "active", true))))
                .andExpect(status().isCreated())
                .andReturn();
        categoryId = om.readTree(catRes.getResponse().getContentAsString()).get("id").asLong();

        // Create Product as Admin
        MvcResult prodRes = mvc.perform(post("/api/v1/admin/products")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.ofEntries(
                                Map.entry("categoryId", categoryId),
                                Map.entry("sku", "SS-TEST-001"),
                                Map.entry("name", "AeroPro Noise Cancelling Headphones"),
                                Map.entry("brand", "AeroSound"),
                                Map.entry("description", "Studio-grade wireless ANC headphones"),
                                Map.entry("price", 4999.00),
                                Map.entry("mrp", 7999.00),
                                Map.entry("stockQuantity", 10),
                                Map.entry("isFeatured", true),
                                Map.entry("isFlashDeal", true),
                                Map.entry("active", true),
                                Map.entry("imageUrls", List.of("/images/products/p-1.webp"))
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        productId = om.readTree(prodRes.getResponse().getContentAsString()).get("id").asLong();

        // Create Address for Customer
        MvcResult addrRes = mvc.perform(post("/api/v1/addresses")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of(
                                "label", "Home",
                                "recipientName", "Test Shopper",
                                "phone", "9876543210",
                                "line1", "10 MG Road",
                                "city", "Bengaluru",
                                "state", "Karnataka",
                                "postalCode", "560001",
                                "country", "India",
                                "isDefault", true))))
                .andExpect(status().isCreated())
                .andReturn();
        addressId = om.readTree(addrRes.getResponse().getContentAsString()).get("id").asLong();
    }

    private String login(String email, String password) throws Exception {
        MvcResult res = mvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of("email", email, "password", password))))
                .andExpect(status().isOk())
                .andReturn();
        return om.readTree(res.getResponse().getContentAsString()).get("token").asText();
    }

    @Test
    void authProtectionAndDuplicateEmail() throws Exception {
        mvc.perform(get("/api/v1/auth/me")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/admin/dashboard")
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of(
                                "fullName", "Dup User",
                                "email", "shopper.test@shopsphere.com",
                                "password", "Shop@123"))))
                .andExpect(status().isConflict());
    }

    @Test
    void cartStockValidationAndIdempotentGPayCheckoutAndCancelRestoresStock() throws Exception {
        // Exceeding stock fails
        mvc.perform(post("/api/v1/cart/items")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of("productId", productId, "quantity", 25))))
                .andExpect(status().isBadRequest());

        // Add 2 units
        mvc.perform(post("/api/v1/cart/items")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of("productId", productId, "quantity", 2))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalItems").value(2))
                .andExpect(jsonPath("$.subtotal").value(9998.00));

        // Checkout with GPay/UPI + idempotency key
        String idemKey = "idem-" + UUID.randomUUID();
        String checkoutBody = om.writeValueAsString(Map.of(
                "addressId", addressId,
                "paymentMethod", "GPAY_UPI",
                "idempotencyKey", idemKey,
                "upiId", "shopper@okaxis",
                "simulateFailure", false
        ));

        MvcResult co1 = mvc.perform(post("/api/v1/orders/checkout")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(checkoutBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("CONFIRMED"))
                .andExpect(jsonPath("$.paymentStatus").value("PAID"))
                .andReturn();
        JsonNode order1 = om.readTree(co1.getResponse().getContentAsString());
        Long orderId = order1.get("id").asLong();
        String orderNumber = order1.get("orderNumber").asText();

        // Duplicate checkout submission returns same order (no double-charge or double stock deduction)
        MvcResult co2 = mvc.perform(post("/api/v1/orders/checkout")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(checkoutBody))
                .andExpect(status().isCreated())
                .andReturn();
        assertThat(om.readTree(co2.getResponse().getContentAsString()).get("orderNumber").asText())
                .isEqualTo(orderNumber);

        // Stock decremented from 10 to 8
        mvc.perform(get("/api/v1/products/aeropro-noise-cancelling-headphones"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.stockQuantity").value(8));

        // Cancel order restores stock to 10 & marks payment refunded
        mvc.perform(post("/api/v1/orders/" + orderId + "/cancel")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of("reason", "Changed my mind"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"))
                .andExpect(jsonPath("$.paymentStatus").value("REFUNDED"));

        mvc.perform(get("/api/v1/products/aeropro-noise-cancelling-headphones"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.stockQuantity").value(10));
    }

    @Test
    void codCheckoutAndPaymentWebhookSignatureVerification() throws Exception {
        // Add 1 unit & place COD order
        mvc.perform(post("/api/v1/cart/items")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of("productId", productId, "quantity", 1))))
                .andExpect(status().isOk());

        MvcResult co = mvc.perform(post("/api/v1/orders/checkout")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of(
                                "addressId", addressId,
                                "paymentMethod", "COD",
                                "idempotencyKey", "cod-" + UUID.randomUUID()
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.paymentStatus").value("COD_PENDING"))
                .andReturn();

        String payRef = om.readTree(co.getResponse().getContentAsString())
                .get("payments").get(0).get("paymentRef").asText();

        // Forged webhook rejected
        mvc.perform(post("/api/v1/payments/webhook")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of(
                                "paymentRef", payRef,
                                "status", "SUCCEEDED",
                                "signature", "bad-sig"))))
                .andExpect(status().isUnauthorized());

        // Legitimate HMAC-signed webhook accepted
        String sig = OrderService.hmacSha256(payRef + ":SUCCEEDED", webhookSecret);
        mvc.perform(post("/api/v1/payments/webhook")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of(
                                "paymentRef", payRef,
                                "status", "SUCCEEDED",
                                "signature", sig))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SUCCEEDED"));
    }

    @Test
    void searchFilterAndAdminAnalytics() throws Exception {
        mvc.perform(get("/api/v1/products?q=AeroPro&minPrice=1000&maxPrice=10000&sortBy=price_asc"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1));

        mvc.perform(get("/api/v1/admin/dashboard")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalProducts").value(1));

        mvc.perform(get("/api/v1/admin/reports/orders.csv")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition", org.hamcrest.Matchers.containsString("shopsphere-sales-report.csv")));
    }
}
