package com.example.template.service;

import com.example.template.api.model.CheckoutRequest;
import com.example.template.entities.CartEntity;
import com.example.template.entities.PurchaseEntity;
import com.example.template.entities.PurchaseItemsEntity;
import com.example.template.entities.UserEntity;
import com.example.template.repository.PurchaseRepository;
import java.util.ArrayList;
import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class PurchaseService {

    private final PurchaseRepository purchaseRepository;
    private final CartService cartService;
    private final UserService userService;

    public void createPurchase(CheckoutRequest checkoutRequest, String orderId) {
        CartEntity cartEntity = cartService.getActiveCartEntityByUserId(checkoutRequest.getUserId());
        UserEntity userEntity = userService.getUserById(checkoutRequest.getUserId());
        if (checkoutRequest.getEmail() != null) {
            userEntity.setEmail(checkoutRequest.getEmail());
        }
        PurchaseEntity purchaseEntity = PurchaseEntity.builder()
            .user(userEntity)
            .orderId(orderId)
            .totalAmount(checkoutRequest.getTotalAmount())
            .purchaseDate(new Date())
            .status("IN_PROGRESS")
            .shippingAddress(checkoutRequest.getShippingAddress())
            .trackingNumber(generateTrackingNumber())
            .deliveryLatitude(checkoutRequest.getDeliveryLatitude())
            .deliveryLongitude(checkoutRequest.getDeliveryLongitude())
            .deliveryLocationLabel(checkoutRequest.getDeliveryLocationLabel())
            .build();
        List<PurchaseItemsEntity> purchaseItemsEntityList = new ArrayList<>();
        cartEntity.getItems().forEach(item -> {
            PurchaseItemsEntity purchaseItemsEntity = PurchaseItemsEntity.builder()
                .itemId(item.getItemId())
                .quantity(item.getQuantity())
                .purchase(purchaseEntity)
                .build();
            purchaseItemsEntityList.add(purchaseItemsEntity);
        });
        purchaseEntity.setItems(purchaseItemsEntityList);
        purchaseRepository.save(purchaseEntity);
    }

    public String confirmPurchase(String orderId, String paymentMethod) {
        PurchaseEntity purchaseEntity = purchaseRepository.findByOrderId(orderId);
        purchaseEntity.setStatus("COMPLETED");
        purchaseEntity.setPaymentMethod(paymentMethod);
        purchaseRepository.save(purchaseEntity);
        return purchaseEntity.getTrackingNumber();
    }

    public Map<Long, Integer> getItemsPurchasedByOrderId(String orderId) {
        PurchaseEntity purchaseEntity = purchaseRepository.findByOrderId(orderId);
        Map<Long, Integer> itemIdToQuantityMap = new HashMap<>();
        purchaseEntity.getItems().forEach(item -> itemIdToQuantityMap.put(item.getItemId(), item.getQuantity()));
        return itemIdToQuantityMap;
    }

    public String trackPurchase(Long purchaseId) {
        return purchaseRepository.findStatusById(purchaseId);
    }

    private String generateTrackingNumber() {
        return UUID.randomUUID().toString().replace("-", "").toUpperCase().substring(0, 10);
    }
}
