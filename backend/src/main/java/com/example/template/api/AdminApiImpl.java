package com.example.template.api;

import com.example.template.api.model.AddInventoryResponse;
import com.example.template.api.model.Item;
import com.example.template.api.model.OrderSummary;
import com.example.template.service.InventoryService;
import com.example.template.service.OrderService;
import com.example.template.service.PurchaseService;
import com.example.template.util.CSVUtil;
import java.io.IOException;
import java.time.LocalDate;
import java.util.List;
import java.util.Objects;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequiredArgsConstructor
@PreAuthorize("hasAuthority('ADMIN')")
public class AdminApiImpl implements AdminApi {

    private final InventoryService inventoryService;
    private final OrderService orderService;
    private final PurchaseService purchaseService;

    public ResponseEntity<String> bulkAddToInventory(@RequestBody MultipartFile file) {
        try {
            inventoryService.updateInventory(CSVUtil.readCsvToDto(file));
        } catch (IOException e) {
            return ResponseEntity.status(500).body("Failed to process the CSV file: " + e.getMessage());
        }
        return ResponseEntity.ok("Inventory updated successfully");
    }

    public ResponseEntity<List<Item>> getInventory(Long page, Long size, String search,
            List<String> categories, List<String> statuses, Double minPrice, Double maxPrice) {
        Pageable pageable = PageRequest.of(page.intValue(), size.intValue());
        boolean hasFilters = Objects.nonNull(search)
            || (categories != null && !categories.isEmpty())
            || (statuses != null && !statuses.isEmpty())
            || Objects.nonNull(minPrice)
            || Objects.nonNull(maxPrice);
        if (hasFilters) {
            return ResponseEntity.ok(inventoryService.getInventory(search, categories, statuses, minPrice, maxPrice, pageable));
        }
        return ResponseEntity.ok(inventoryService.getInventory(pageable));
    }

    @Override
    public ResponseEntity<List<OrderSummary>> getOrders(Long page, Long size, String search,
            List<String> statuses, LocalDate dateFrom, LocalDate dateTo, Double minAmount, Double maxAmount) {
        Pageable pageable = PageRequest.of(page.intValue(), size.intValue());
        boolean hasFilters = Objects.nonNull(search)
            || (statuses != null && !statuses.isEmpty())
            || Objects.nonNull(dateFrom)
            || Objects.nonNull(dateTo)
            || Objects.nonNull(minAmount)
            || Objects.nonNull(maxAmount);
        if (hasFilters) {
            return ResponseEntity.ok(orderService.getAllOrders(search, statuses, dateFrom, dateTo, minAmount, maxAmount, pageable));
        }
        return ResponseEntity.ok(orderService.getAllOrders(pageable));
    }

    public ResponseEntity<AddInventoryResponse> addToInventory(@RequestBody Item item) {
        try {
            String preSignedUrl = inventoryService.addItem(item);
            return ResponseEntity.status(HttpStatus.CREATED).body(AddInventoryResponse.builder()
                .message("Product added successfully").preSignedUrl(preSignedUrl).build());
        } catch (Exception exception) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(AddInventoryResponse.builder()
                .message("Failed to add product").build());
        }
    }

    public ResponseEntity<Item> updateInventory(Long itemId, @RequestBody Item item) {
        return ResponseEntity.ok(inventoryService.updateItem(itemId, item));
    }

    public ResponseEntity<String> deleteItemFromInventory(Long itemId) {
        inventoryService.deleteItem(itemId);
        return ResponseEntity.ok("Product deleted successfully");
    }

    public ResponseEntity<Boolean> updateOrderStatus(String orderId, String status) {
        return ResponseEntity.ok(purchaseService.updateOrderStatus(orderId, status));
    }
}
