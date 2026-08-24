package com.example.template.service;

import com.example.template.api.model.OrderItem;
import com.example.template.api.model.OrderSummary;
import com.example.template.entities.PurchaseEntity;
import com.example.template.entities.PurchaseItemsEntity;
import com.example.template.repository.PurchaseRepository;
import com.example.template.repository.PurchaseSpecifications;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Objects;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
@RequiredArgsConstructor
public class OrderService {

    private final PurchaseRepository purchaseRepository;

    public List<OrderSummary> getOrdersByUserId(Long userId) {
        List<PurchaseEntity> purchases = purchaseRepository.findByUser_IdOrderByPurchaseDateDesc(userId);
        return purchases.stream().map(this::toOrderSummary).collect(Collectors.toList());
    }

    public List<OrderSummary> getAllOrders(Pageable pageable) {
        List<PurchaseEntity> purchases = purchaseRepository.findAllByOrderByPurchaseDateDesc(pageable);
        return purchases.stream().map(this::toOrderSummary).collect(Collectors.toList());
    }

    public List<OrderSummary> getAllOrders(String search, List<String> statuses, LocalDate dateFrom,
                                           LocalDate dateTo, Double minAmount, Double maxAmount, Pageable pageable) {
        Specification<PurchaseEntity> spec = PurchaseSpecifications.withFilters(
            search, statuses, dateFrom, dateTo, minAmount, maxAmount);
        return purchaseRepository.findAll(spec, pageable).stream()
                .map(this::toOrderSummary).collect(Collectors.toList());
    }

    private OrderSummary toOrderSummary(PurchaseEntity purchase) {
        List<OrderItem> orderItems = purchase.getItems().stream().map(pi -> {
            OrderItem oi = new OrderItem();
            oi.setItemId(pi.getItemId());
            oi.setName(pi.getItemName() != null ? pi.getItemName() : "Unknown item");
            oi.setQuantity(pi.getQuantity());
            oi.setPrice(pi.getUnitPrice());
            return oi;
        }).collect(Collectors.toList());

        OrderSummary summary = new OrderSummary();
        summary.setId(purchase.getId());
        summary.setCustomerName(purchase.getUser() != null ? purchase.getUser().getName() : "Unknown customer");
        summary.setTrackingNumber(purchase.getTrackingNumber());
        summary.setPurchaseDate(purchase.getPurchaseDate() != null
            ? purchase.getPurchaseDate().toInstant().atOffset(ZoneOffset.UTC)
            : null);
        summary.setStatus(purchase.getStatus());
        summary.setTotalAmount(purchase.getTotalAmount());
        summary.setShippingAddress(purchase.getShippingAddress());
        summary.setPaymentMethod(purchase.getPaymentMethod());
        summary.setItems(orderItems);
        return summary;
    }
}
