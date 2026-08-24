package com.example.template.service;

import com.example.template.api.model.CheckoutResponse;
import com.example.template.api.model.PaymentRequest;
import com.example.template.api.model.PaymentResponse;
import com.example.template.enums.PurchaseStatus;
import com.razorpay.Order;
import com.razorpay.RazorpayClient;
import com.razorpay.RazorpayException;
import org.json.JSONObject;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class PaymentService {

    private final CartService cartService;
    private final PurchaseService purchaseService;
    private final RazorpayClient razorpayClient;

    public PaymentService(
            CartService cartService,
            PurchaseService purchaseService,
            @Value("${razorpay.key.id}") String razorpayKeyId,
            @Value("${razorpay.key.secret}") String razorpayKeySecret) throws RazorpayException {
        this.cartService = cartService;
        this.purchaseService = purchaseService;
        this.razorpayClient = new RazorpayClient(razorpayKeyId, razorpayKeySecret);
    }

    public CheckoutResponse createOrder(Double amount) {
        try {
            CheckoutResponse response = new CheckoutResponse();
            JSONObject orderRequest = new JSONObject();
            orderRequest.put("amount", Math.round(amount * 100));
            orderRequest.put("currency", "INR");
            orderRequest.put("receipt", "receipt#1");

            Order order = razorpayClient.orders.create(orderRequest);
            response.setAmount(Integer.toUnsignedLong(order.get("amount")));
            response.setCurrency(order.get("currency"));
            response.setRazorpayOrderId(order.get("id"));
            return response;
        } catch (Exception e) {
            throw new RuntimeException("Order creation failed", e);
        }
    }

    public PaymentResponse confirmPayment(PaymentRequest request) {
        try {
            com.razorpay.Payment payment = razorpayClient.payments.fetch(request.getPaymentId());
            if ("captured".equals(payment.get("status"))) {
                String paymentMethod = payment.get("method");
                String trackingNo = purchaseService.confirmPurchase(request.getOrderId(), paymentMethod, PurchaseStatus.PROCESSING.toString());
                return PaymentResponse.builder()
                    .status(PaymentResponse.StatusEnum.SUCCESS)
                    .message("Payment successful")
                    .trackingNo(trackingNo)
                    .build();
            } else {
                String trackingNo = purchaseService.confirmPurchase(request.getOrderId(), null, PurchaseStatus.FAILED.toString());
                return PaymentResponse.builder()
                    .status(PaymentResponse.StatusEnum.FAILURE)
                    .message("Payment failed with status: " + payment.get("status"))
                    .trackingNo(trackingNo)
                    .build();
            }
        } catch (RazorpayException e) {
            return PaymentResponse.builder()
                .status(PaymentResponse.StatusEnum.ERROR)
                .message("Payment confirmation failed: " + e.getMessage())
                .build();
        }
    }
}