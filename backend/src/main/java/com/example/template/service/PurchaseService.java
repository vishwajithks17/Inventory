package com.example.template.service;

import com.example.template.api.model.CheckoutRequest;
import com.example.template.api.model.Item;
import com.example.template.api.model.User;
import com.example.template.entities.CartEntity;
import com.example.template.entities.CartItemsEntity;
import com.example.template.entities.PurchaseEntity;
import com.example.template.entities.PurchaseItemsEntity;
import com.example.template.entities.UserEntity;
import com.example.template.enums.PurchaseStatus;
import com.example.template.repository.PurchaseRepository;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
@RequiredArgsConstructor
public class PurchaseService {

    private final PurchaseRepository purchaseRepository;
    private final CartService cartService;
    private final UserService userService;
    private final InventoryService inventoryService;

    public void createPurchase(CheckoutRequest checkoutRequest, String orderId) {
        CartEntity cartEntity = cartService.getActiveCartEntityByUserId(checkoutRequest.getUserId());
        UserEntity userEntity;
        if (checkoutRequest.getIsAdminDriven()) {
            userEntity = userService.getUserByPhoneNo(checkoutRequest.getPhoneNo());
            // Create user entry if the customer is new
            if(Objects.isNull(userEntity)) {
                userEntity = UserEntity.builder()
                    .phoneNo(checkoutRequest.getPhoneNo())
                        .name(checkoutRequest.getPhoneNo())
                            .email(checkoutRequest.getEmail())
                                .role(User.RoleEnum.USER.getValue())
                                    .build();
                userEntity = userService.createUser(userEntity);
            }
        } else {
            userEntity = userService.getUserById(checkoutRequest.getUserId());
        }
        if (checkoutRequest.getEmail() != null) {
            userEntity.setEmail(checkoutRequest.getEmail());
        }
        PurchaseEntity purchaseEntity = PurchaseEntity.builder()
            .user(userEntity)
            .orderId(orderId)
            .totalAmount(checkoutRequest.getTotalAmount())
            .purchaseDate(new Date())
            .status(PurchaseStatus.PENDING.toString())
            .shippingAddress(checkoutRequest.getShippingAddress())
            .trackingNumber(generateTrackingNumber())
            .deliveryLatitude(checkoutRequest.getDeliveryLatitude())
            .deliveryLongitude(checkoutRequest.getDeliveryLongitude())
            .deliveryLocationLabel(checkoutRequest.getDeliveryLocationLabel())
            .isAdminDriven(checkoutRequest.getIsAdminDriven())
            .build();
        List<Long> itemIds = cartEntity.getItems().stream()
            .map(CartItemsEntity::getItemId)
            .collect(Collectors.toList());
        Map<Long, Item> itemMap = inventoryService.getItemsByIds(itemIds).stream()
            .collect(Collectors.toMap(Item::getId, i -> i));
        Map<String, Double> priceOverrides = checkoutRequest.getItemPriceOverrides() != null
            ? checkoutRequest.getItemPriceOverrides()
            : Collections.emptyMap();

        List<PurchaseItemsEntity> purchaseItemsEntityList = new ArrayList<>();
        cartEntity.getItems().forEach(cartItem -> {
            Item inventoryItem = itemMap.get(cartItem.getItemId());
            String itemName = inventoryItem != null ? inventoryItem.getName() : "Unknown";
            double unitPrice = priceOverrides.containsKey(String.valueOf(cartItem.getItemId()))
                ? priceOverrides.get(String.valueOf(cartItem.getItemId()))
                : (inventoryItem != null ? inventoryItem.getPrice() : 0.0);
            PurchaseItemsEntity purchaseItemsEntity = PurchaseItemsEntity.builder()
                .itemId(cartItem.getItemId())
                .quantity(cartItem.getQuantity())
                .itemName(itemName)
                .unitPrice(unitPrice)
                .purchase(purchaseEntity)
                .build();
            purchaseItemsEntityList.add(purchaseItemsEntity);
        });
        purchaseEntity.setItems(purchaseItemsEntityList);
        purchaseRepository.save(purchaseEntity);
    }

    public String confirmPurchase(String orderId, String paymentMethod, String status) {
        PurchaseEntity purchaseEntity = purchaseRepository.findByOrderId(orderId);
        purchaseEntity.setStatus(status);
        purchaseEntity.setPaymentMethod(paymentMethod);
        purchaseRepository.save(purchaseEntity);
        return purchaseEntity.getTrackingNumber();
    }

    public Map<Long, Double> getItemsPurchasedByOrderId(String orderId) {
        PurchaseEntity purchaseEntity = purchaseRepository.findByOrderId(orderId);
        Map<Long, Double> itemIdToQuantityMap = new HashMap<>();
        purchaseEntity.getItems().forEach(item -> itemIdToQuantityMap.put(item.getItemId(), item.getQuantity()));
        return itemIdToQuantityMap;
    }

    public String trackPurchase(Long purchaseId) {
        return purchaseRepository.findStatusById(purchaseId);
    }

    private String generateTrackingNumber() {
        return UUID.randomUUID().toString().replace("-", "").toUpperCase().substring(0, 10);
    }

    public Boolean updateOrderStatus(String trackingNo, String status) {
        Optional<PurchaseEntity> purchaseEntity = purchaseRepository.findByTrackingNumber(trackingNo);
        purchaseEntity.ifPresentOrElse(purchase -> {
            purchase.setStatus(PurchaseStatus.valueOf(status.toUpperCase()).toString());
            purchaseRepository.save(purchase);
            }, () -> {
            throw new RuntimeException();
        });
        return true;
    }
}
