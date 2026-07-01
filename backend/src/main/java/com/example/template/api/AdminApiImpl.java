package com.example.template.api;

import com.example.template.api.model.AddInventoryResponse;
import com.example.template.api.model.Item;
import com.example.template.api.model.OrderSummary;
import com.example.template.service.InventoryService;
import com.example.template.service.OrderService;
import com.example.template.util.CSVUtil;
import java.io.IOException;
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

    public ResponseEntity<String> bulkAddToInventory(@RequestBody MultipartFile file) {
        try {
            inventoryService.updateInventory(CSVUtil.readCsvToDto(file));
        } catch (IOException e) {
            return ResponseEntity.status(500).body("Failed to process the CSV file: " + e.getMessage());
        }
        return ResponseEntity.ok("Inventory updated successfully");
    }

    public ResponseEntity<List<Item>> getInventory(Long page, Long size, String search) {
        Pageable pageable = PageRequest.of(page.intValue(), size.intValue());
        if(Objects.nonNull(search)) {
            return ResponseEntity.ok(inventoryService.getInventory(search, pageable));
        }
        return ResponseEntity.ok(inventoryService.getInventory(pageable));
    }

    @Override
    public ResponseEntity<List<OrderSummary>> getOrders(Long page, Long size, String search) {
        Pageable pageable = PageRequest.of(page.intValue(), size.intValue());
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
}
