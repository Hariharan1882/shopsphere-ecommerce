package com.shopsphere.repository;

import com.shopsphere.entity.Payment;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, Long> {
    Optional<Payment> findByPaymentRef(String paymentRef);
    Page<Payment> findAllByOrderByCreatedAtDesc(Pageable pageable);
}
