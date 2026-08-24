package com.example.template.repository;

import com.example.template.entities.PurchaseEntity;
import jakarta.persistence.criteria.Predicate;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import org.springframework.data.jpa.domain.Specification;

public class PurchaseSpecifications {

    private PurchaseSpecifications() {}

    public static Specification<PurchaseEntity> withFilters(
            String search,
            List<String> statuses,
            LocalDate dateFrom,
            LocalDate dateTo,
            Double minAmount,
            Double maxAmount) {

        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (search != null && !search.isBlank()) {
                String pattern = "%" + search.toLowerCase() + "%";
                predicates.add(cb.or(
                    cb.like(cb.lower(root.get("trackingNumber")), pattern),
                    cb.like(cb.lower(root.join("user").get("name")), pattern)
                ));
            }

            if (statuses != null && !statuses.isEmpty()) {
                predicates.add(root.get("status").in(statuses));
            }

            if (dateFrom != null) {
                Date from = Date.from(dateFrom.atStartOfDay(ZoneId.systemDefault()).toInstant());
                predicates.add(cb.greaterThanOrEqualTo(root.get("purchaseDate"), from));
            }

            if (dateTo != null) {
                Date to = Date.from(dateTo.plusDays(1).atStartOfDay(ZoneId.systemDefault()).toInstant());
                predicates.add(cb.lessThan(root.get("purchaseDate"), to));
            }

            if (minAmount != null) {
                predicates.add(cb.ge(root.get("totalAmount"), minAmount));
            }

            if (maxAmount != null) {
                predicates.add(cb.le(root.get("totalAmount"), maxAmount));
            }

            query.orderBy(cb.desc(root.get("purchaseDate")));
            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
