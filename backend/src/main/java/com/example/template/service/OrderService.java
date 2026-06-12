package com.example.template.service;

import com.example.template.api.model.Item;
import com.example.template.api.model.OrderItem;
import com.example.template.api.model.OrderSummary;
import com.example.template.entities.PurchaseEntity;
import com.example.template.entities.PurchaseItemsEntity;
import com.example.template.repository.PurchaseRepository;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class OrderService {

    private final PurchaseRepository purchaseRepository;
    private final InventoryService inventoryService;

    public List<OrderSummary> getOrdersByUserId(Long userId) {
        List<PurchaseEntity> purchases = purchaseRepository.findByUser_IdOrderByPurchaseDateDesc(userId);

        List<Long> allItemIds = purchases.stream()
            .flatMap(p -> p.getItems().stream())
            .map(PurchaseItemsEntity::getItemId)
            .distinct()
            .collect(Collectors.toList());

        Map<Long, String> itemIdToName = inventoryService.getItemsByIds(allItemIds).stream()
            .collect(Collectors.toMap(Item::getId, Item::getName));

        return purchases.stream().map(purchase -> {
            List<OrderItem> orderItems = purchase.getItems().stream().map(pi -> {
                OrderItem oi = new OrderItem();
                oi.setItemId(pi.getItemId());
                oi.setName(itemIdToName.getOrDefault(pi.getItemId(), "Unknown item"));
                oi.setQuantity(pi.getQuantity());
                return oi;
            }).collect(Collectors.toList());

            OrderSummary summary = new OrderSummary();
            summary.setId(purchase.getId());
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
        }).collect(Collectors.toList());
    }
}
