package com.example.template.api;

import com.example.template.api.model.Cart;
import com.example.template.api.model.CheckoutRequest;
import com.example.template.api.model.CheckoutResponse;
import com.example.template.api.model.Item;
import com.example.template.api.model.OrderSummary;
import com.example.template.api.model.PaymentRequest;
import com.example.template.api.model.PaymentResponse;
import com.example.template.service.CartService;
import com.example.template.service.InventoryService;
import com.example.template.service.OrderService;
import com.example.template.service.PaymentService;
import com.example.template.service.PurchaseService;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
@PreAuthorize("hasAnyAuthority('USER', 'ADMIN')")
public class CustomerApiImpl implements CustomerApi {

    private final InventoryService inventoryService;
    private final CartService cartService;
    private final PaymentService paymentService;
    private final PurchaseService purchaseService;
    private final OrderService orderService;

    public ResponseEntity<List<Item>> getItems(Long page, Long size, String search) {
        Pageable pageable = PageRequest.of(page.intValue(), size.intValue());
        if(Objects.nonNull(search)) {
            return ResponseEntity.ok(inventoryService.getInventory(search, pageable));
        }
        return ResponseEntity.ok(inventoryService.getInventory(pageable));
    }

    public ResponseEntity<Boolean> addToCart(Long userId, Long itemId, Integer quantity) {
        return ResponseEntity.ok(cartService.addToCart(userId, itemId, quantity));
    }
    public ResponseEntity<Cart> getCart(Long userId) {
        return ResponseEntity.ok(cartService.getActiveCartByUserId(userId));
    }

    public ResponseEntity<CheckoutResponse> checkout(CheckoutRequest checkoutRequest) {
        CheckoutResponse checkoutResponse = paymentService.createOrder(checkoutRequest.getTotalAmount());
        purchaseService.createPurchase(checkoutRequest, checkoutResponse.getRazorpayOrderId());
        return ResponseEntity.ok(checkoutResponse);
    }

    public ResponseEntity<PaymentResponse> confirmPayment(PaymentRequest paymentRequest) {
        PaymentResponse paymentResponse = paymentService.confirmPayment(paymentRequest);
        if(PaymentResponse.StatusEnum.SUCCESS.equals(paymentResponse.getStatus())) {
            cartService.clearCart(paymentRequest.getUserId());
            Map<Long, Integer> itemIdToQuantityMap = purchaseService.getItemsPurchasedByOrderId(paymentRequest.getOrderId());
            inventoryService.updateInventoryStockForAPurchase(itemIdToQuantityMap);
            return ResponseEntity.ok(paymentResponse);
        } else if(PaymentResponse.StatusEnum.FAILURE.equals(paymentResponse.getStatus())) {
            return ResponseEntity.status(HttpStatus.PAYMENT_REQUIRED).body(paymentResponse);
        }
        return ResponseEntity.internalServerError().body(paymentResponse);
    }

    public ResponseEntity<String> trackPurchase(Long purchaseId) {
        return ResponseEntity.ok(purchaseService.trackPurchase(purchaseId));
    }

    public ResponseEntity<List<OrderSummary>> getCustomerOrders(Long userId) {
        return ResponseEntity.ok(orderService.getOrdersByUserId(userId));
    }
}
