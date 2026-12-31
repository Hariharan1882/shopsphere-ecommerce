package com.shopsphere.service;

import com.shopsphere.dto.Dtos.AddressDto;
import com.shopsphere.dto.Dtos.AddressRequest;
import com.shopsphere.entity.Address;
import com.shopsphere.entity.User;
import com.shopsphere.exception.ApiException;
import com.shopsphere.repository.AddressRepository;
import com.shopsphere.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class AddressService {
    private final AddressRepository addressRepo;
    private final UserRepository userRepo;
    private final DtoMapper mapper;

    public AddressService(AddressRepository addressRepo, UserRepository userRepo, DtoMapper mapper) {
        this.addressRepo = addressRepo;
        this.userRepo = userRepo;
        this.mapper = mapper;
    }

    public List<AddressDto> list(Long userId) {
        return addressRepo.findByUserIdOrderByIsDefaultDescCreatedAtDesc(userId).stream()
                .map(mapper::toAddressDto)
                .toList();
    }

    @Transactional
    public AddressDto create(Long userId, AddressRequest req) {
        User user = userRepo.findById(userId).orElseThrow(() -> ApiException.notFound("User not found"));
        boolean firstAddress = addressRepo.findByUserIdOrderByIsDefaultDescCreatedAtDesc(userId).isEmpty();
        if (req.isDefault() || firstAddress) {
            addressRepo.clearDefaultForUser(userId);
        }
        Address a = new Address();
        a.setUser(user);
        applyFields(a, req);
        a.setDefault(req.isDefault() || firstAddress);
        return mapper.toAddressDto(addressRepo.save(a));
    }

    @Transactional
    public AddressDto update(Long userId, Long id, AddressRequest req) {
        Address a = addressRepo.findByIdAndUserId(id, userId)
                .orElseThrow(() -> ApiException.notFound("Address not found"));
        if (req.isDefault()) {
            addressRepo.clearDefaultForUser(userId);
        }
        applyFields(a, req);
        a.setDefault(req.isDefault());
        return mapper.toAddressDto(addressRepo.save(a));
    }

    @Transactional
    public void delete(Long userId, Long id) {
        Address a = addressRepo.findByIdAndUserId(id, userId)
                .orElseThrow(() -> ApiException.notFound("Address not found"));
        addressRepo.delete(a);
    }

    private void applyFields(Address a, AddressRequest req) {
        a.setLabel(req.label().trim());
        a.setRecipientName(req.recipientName().trim());
        a.setPhone(req.phone().trim());
        a.setLine1(req.line1().trim());
        a.setLine2(req.line2() != null ? req.line2().trim() : null);
        a.setLandmark(req.landmark() != null ? req.landmark().trim() : null);
        a.setCity(req.city().trim());
        a.setState(req.state().trim());
        a.setPostalCode(req.postalCode().trim());
        a.setCountry(req.country() != null && !req.country().isBlank() ? req.country().trim() : "India");
    }
}
