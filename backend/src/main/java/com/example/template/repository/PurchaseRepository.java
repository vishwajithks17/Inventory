package com.example.template.repository;

import com.example.template.entities.PurchaseEntity;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface PurchaseRepository extends JpaRepository<PurchaseEntity, Long>, JpaSpecificationExecutor<PurchaseEntity> {

    String findStatusById(Long id);

    PurchaseEntity findByOrderId(String orderId);

    List<PurchaseEntity> findByUser_IdOrderByPurchaseDateDesc(Long userId);

    List<PurchaseEntity> findAllByOrderByPurchaseDateDesc(Pageable pageable);

    Optional<PurchaseEntity> findByTrackingNumber(String trackingNumber);
}
