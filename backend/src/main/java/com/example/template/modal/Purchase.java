package com.example.template.modal;

import java.util.List;
import lombok.Data;

@Data
public class Purchase {

    private long id;
    private Long userId;
    private List<Long> itemIds;
    private double totalPrice;
    private String purchaseDate;
    private String status;
    private String shippingAddress;
    private String paymentMethod;
    private String trackingNumber;
}
