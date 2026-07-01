package com.example.template.repository;

import com.example.template.entities.PurchaseEntity;
import java.util.List;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface PurchaseRepository extends JpaRepository<PurchaseEntity, Long> {

    String findStatusById(Long id);

    PurchaseEntity findByOrderId(String orderId);

    List<PurchaseEntity> findByUser_IdOrderByPurchaseDateDesc(Long userId);

    List<PurchaseEntity> findAllByOrderByPurchaseDateDesc(Pageable pageable);
}
