package com.example.template.service;

import com.example.template.api.model.Item;
import com.example.template.entities.ItemEntity;
import com.example.template.enums.ImageUploadStatus;
import com.example.template.mapper.CustomMapper;
import com.example.template.repository.ItemRepository;
import com.example.template.repository.ItemSpecifications;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
public class InventoryService {

    @Value("${stock.threshold}")
    private Integer stockThreshold;

    private final ItemRepository itemRepository;
    private final CustomMapper customMapper;
    private final BlobStorageService blobStorageService;

    public void updateInventory(List<Item> items) {
        List<ItemEntity> itemsToSave = items.stream().map(customMapper::toItemEntity).collect(Collectors.toList());
        itemRepository.saveAll(itemsToSave);
    }

    public List<Item> getInventory(Pageable pageable) {
        return itemRepository.findAll(pageable).stream()
                .map(this::toItemWithPreSignedUrlAndStockStatus)
                .collect(Collectors.toList());
    }

    public List<Item> getInventory(String search, Pageable pageable) {
        return itemRepository.searchByNameOrCategory(search, pageable).stream()
                .map(this::toItemWithPreSignedUrlAndStockStatus)
                .collect(Collectors.toList());
    }

    public List<Item> getInventory(String search, List<String> categories, List<String> statuses,
                                   Double minPrice, Double maxPrice, Pageable pageable) {
        Specification<ItemEntity> spec = ItemSpecifications.withFilters(
            search, categories, statuses, minPrice, maxPrice, stockThreshold);
        return itemRepository.findAll(spec, pageable).stream()
                .map(this::toItemWithPreSignedUrlAndStockStatus)
                .collect(Collectors.toList());
    }

    public List<Item> getItemsByIds(List<Long> itemIds) {
        return itemRepository.findAllById(itemIds).stream()
                .map(this::toItemWithPreSignedUrlAndStockStatus)
                .collect(Collectors.toList());
    }

    public String addItem(Item item) {
        ItemEntity entity = customMapper.toItemEntity(item);
        entity.setImageUploadStatus(Boolean.TRUE.equals(item.getImageUploaded())
                ? ImageUploadStatus.UPLOADED
                : ImageUploadStatus.MISSING);
        itemRepository.save(entity);

        if (ImageUploadStatus.UPLOADED.equals(entity.getImageUploadStatus())) {
            return blobStorageService.generatePutPresignedUrl(item.getName());
        }
        return null;
    }

    public Item updateItem(Long itemId, Item item) {
        ItemEntity existing = itemRepository.findById(itemId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Item not found: " + itemId));
        existing.setName(item.getName());
        existing.setCategory(item.getCategory());
        existing.setPrice(item.getPrice());
        existing.setQuantity(item.getQuantity());
        existing.setCategory(item.getCategory());
        if (Boolean.TRUE.equals(item.getImageUploaded())) {
            existing.setImageUploadStatus(ImageUploadStatus.UPLOADED);
        }
        Item updatedItem = customMapper.toItem(itemRepository.save(existing));
        updatedItem.setPreSignedUrl(blobStorageService.generatePutPresignedUrl(updatedItem.getName()));
        return updatedItem;
    }

    private Item toItemWithPreSignedUrlAndStockStatus(ItemEntity entity) {
        Item item = customMapper.toItem(entity);
        if (ImageUploadStatus.UPLOADED.equals(entity.getImageUploadStatus())) {
            item.setPreSignedUrl(blobStorageService.generateGetPresignedUrl(entity.getName()));
        }
        item.setStatus(determineStockStatus(item.getQuantity()));
        return item;
    }

    private Item.StatusEnum determineStockStatus(double quantity) {
        return (quantity > 0 && quantity < stockThreshold) ? Item.StatusEnum.LOW_STOCK : (quantity > 0 ? Item.StatusEnum.IN_STOCK : Item.StatusEnum.OUT_OF_STOCK);
    }

    public void deleteItem(Long itemId) {
        ItemEntity existing = itemRepository.findById(itemId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Item not found: " + itemId));
        itemRepository.deleteById(itemId);
        blobStorageService.deleteObject(existing.getName());
    }

    public void updateInventoryStockForAPurchase(Map<Long, Double> itemIdToQuantityMap) {
        List<ItemEntity> itemsToUpdate = itemRepository.findAllById(itemIdToQuantityMap.keySet());
        itemsToUpdate.forEach(item -> {
            Double quantityPurchased = itemIdToQuantityMap.get(item.getId());
            item.setQuantity(item.getQuantity() - quantityPurchased);
        });
        itemRepository.saveAll(itemsToUpdate);
    }
}
