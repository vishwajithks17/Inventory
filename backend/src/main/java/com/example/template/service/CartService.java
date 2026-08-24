package com.example.template.service;

import com.example.template.api.model.Cart;
import com.example.template.api.model.Item;
import com.example.template.entities.CartEntity;
import com.example.template.entities.CartItemsEntity;
import com.example.template.repository.CartRepository;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Date;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional
public class CartService {

    private final CartRepository cartRepository;
    private final InventoryService inventoryService;

    public CartEntity getActiveCartEntityByUserId(Long userId) {
        return cartRepository.findByUserIdAndIsActive(userId, true);
    }

    public Boolean addToCart(Long userId, Long itemId, double quantity) {
        CartEntity cartEntity = getActiveCartEntityByUserId(userId);
        if(Objects.nonNull(cartEntity)) {
            for(CartItemsEntity cartItems : cartEntity.getItems()) {
                if(cartItems.getItemId().equals(itemId)) {
                    double newQty = cartItems.getQuantity() + quantity;
                    if (newQty <= 0) {
                        cartEntity.getItems().remove(cartItems);
                    } else {
                        cartItems.setQuantity(newQty);
                    }
                    cartRepository.save(cartEntity);
                    return true;
                }
            }
            CartItemsEntity cartItemsEntity = CartItemsEntity.builder()
                .itemId(itemId)
                .quantity(quantity)
                .cart(cartEntity)
                .build();
            cartEntity.getItems().add(cartItemsEntity);
            cartRepository.save(cartEntity);
            return true;
        }
        cartEntity = CartEntity.builder()
            .userId(userId)
            .createdDate(new Date())
            .isActive(true)
            .build();
        CartItemsEntity cartItemsEntity = CartItemsEntity.builder()
            .itemId(itemId)
            .quantity(quantity)
            .cart(cartEntity)
            .build();
        cartEntity.setItems(Collections.singletonList(cartItemsEntity));
        cartRepository.save(cartEntity);
        return true;
    }

    public Cart getActiveCartByUserId(Long userId) {
        CartEntity cartEntity = getActiveCartEntityByUserId(userId);
        if (Objects.isNull(cartEntity)) return null;

        Map<Long, Double> cartQuantities = cartEntity.getItems().stream()
            .collect(Collectors.toMap(CartItemsEntity::getItemId, CartItemsEntity::getQuantity));

        List<Item> items = inventoryService.getItemsByIds(new ArrayList<>(cartQuantities.keySet()));
        items.forEach(item -> item.setQuantity(cartQuantities.get(item.getId())));

        return Cart.builder()
            .items(items)
            .createdDate(cartEntity.getCreatedDate().toInstant().atOffset(java.time.ZoneOffset.UTC))
            .build();
    }

    public void clearCart(Long userId) {
        CartEntity cartEntity = cartRepository.findByUserIdAndIsActive(userId, true);
        cartEntity.setActive(false);
        cartRepository.save(cartEntity);
    }

}
