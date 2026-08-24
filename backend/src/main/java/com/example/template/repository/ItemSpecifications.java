package com.example.template.repository;

import com.example.template.entities.ItemEntity;
import jakarta.persistence.criteria.Predicate;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.jpa.domain.Specification;

public class ItemSpecifications {

    private ItemSpecifications() {}

    public static Specification<ItemEntity> withFilters(
            String search,
            List<String> categories,
            List<String> statuses,
            Double minPrice,
            Double maxPrice,
            int stockThreshold) {

        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (search != null && !search.isBlank()) {
                String pattern = "%" + search.toLowerCase() + "%";
                predicates.add(cb.like(cb.lower(root.get("name")), pattern));
            }

            if (categories != null && !categories.isEmpty()) {
                predicates.add(root.get("category").in(categories));
            }

            if (minPrice != null) {
                predicates.add(cb.ge(root.get("price"), minPrice));
            }

            if (maxPrice != null) {
                predicates.add(cb.le(root.get("price"), maxPrice));
            }

            if (statuses != null && !statuses.isEmpty()) {
                List<Predicate> statusPredicates = new ArrayList<>();
                if (statuses.contains("In Stock")) {
                    statusPredicates.add(cb.ge(root.<Double>get("quantity"), (double) stockThreshold));
                }
                if (statuses.contains("Low Stock")) {
                    statusPredicates.add(cb.and(
                        cb.gt(root.<Double>get("quantity"), 0.0),
                        cb.lt(root.<Double>get("quantity"), (double) stockThreshold)
                    ));
                }
                if (statuses.contains("Out of Stock")) {
                    statusPredicates.add(cb.le(root.<Double>get("quantity"), 0.0));
                }
                if (!statusPredicates.isEmpty()) {
                    predicates.add(cb.or(statusPredicates.toArray(new Predicate[0])));
                }
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
