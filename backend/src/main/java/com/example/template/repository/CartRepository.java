package com.example.template.repository;

import com.example.template.entities.CartEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface CartRepository extends JpaRepository<CartEntity, Long> {

    public CartEntity findByUserIdAndIsActive(Long userId, Boolean isActive);

}
