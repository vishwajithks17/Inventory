import { useCallback, useEffect, useRef, useState } from "react";
import { ProductCard } from "./ProductCard";
import { SearchBar, FilterButton } from "../Common";
import type { FilterGroup } from "../Common/FilterButton";
import styles from "./FeaturedProductsSection.module.scss";
import { customerApi } from "../../lib/api-client";
import { useAuth } from "../../context/AuthContext";
import type { Item } from "../../api";

const featuredFilterGroups: FilterGroup[] = [
  {
    key: "category",
    label: "Category",
    type: "checkbox",
    options: [
      { label: "Tools", value: "Tools" },
      { label: "Power Tools", value: "Power Tools" },
      { label: "Measuring", value: "Measuring" },
      { label: "Safety", value: "Safety" },
      { label: "Storage", value: "Storage" },
    ],
  },
  {
    key: "price",
    label: "Price Range",
    type: "number-range",
    prefix: "₹",
    min: 0,
    max: 5000,
    step: 100,
  },
];

const PAGE_SIZE = 12;

export function FeaturedProductsSection() {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [productsList, setProductsList] = useState<Item[]>([]);
  const [activeFilters, setActiveFilters] = useState<Record<string, string[]>>({});
  const [cartQtyMap, setCartQtyMap] = useState<Record<number, number>>({});
  const [isLoading, setIsLoading] = useState(false);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef(0);
  const hasMoreRef = useRef(true);
  const isLoadingRef = useRef(false);
  const searchQueryRef = useRef(searchQuery);
  searchQueryRef.current = searchQuery;

  const fetchPage = useCallback((pageNum: number, query: string, replace: boolean) => {
    isLoadingRef.current = true;
    setIsLoading(true);
    customerApi.getItems(pageNum, PAGE_SIZE, query || undefined)
      .then((res) => {
        setProductsList((prev) => replace ? res.data : [...prev, ...res.data]);
        hasMoreRef.current = res.data.length === PAGE_SIZE;
      })
      .catch((err) => console.error("Failed to get Items", err))
      .finally(() => {
        isLoadingRef.current = false;
        setIsLoading(false);
      });
  }, []);

  useEffect(() => {
    pageRef.current = 0;
    hasMoreRef.current = true;
    fetchPage(0, searchQuery, true);
  }, [searchQuery, fetchPage]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMoreRef.current && !isLoadingRef.current) {
          const nextPage = pageRef.current + 1;
          pageRef.current = nextPage;
          fetchPage(nextPage, searchQueryRef.current, false);
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [fetchPage]);

  const syncCartQtyMap = useCallback(() => {
    if (!user?.id) return;
    customerApi.getCart(parseInt(user.id, 10))
      .then((res) => {
        const map: Record<number, number> = {};
        res.data.items?.forEach((item) => {
          if (item.id != null) map[item.id] = item.quantity ?? 0;
        });
        setCartQtyMap(map);
      })
      .catch(() => {});
  }, [user?.id]);

  useEffect(() => {
    syncCartQtyMap();
  }, [syncCartQtyMap]);

  useEffect(() => {
    window.addEventListener("cartUpdated", syncCartQtyMap);
    return () => window.removeEventListener("cartUpdated", syncCartQtyMap);
  }, [syncCartQtyMap]);

  const displayedProducts = productsList.filter((product) => {
    return Object.entries(activeFilters).every(([key, values]) => {
      if (values.length === 0) return true;
      const group = featuredFilterGroups.find((g) => g.key === key);
      const rowValue = (product as unknown as Record<string, unknown>)[key];

      if (group?.type === "number-range") {
        const [min, max] = values;
        const num = Number(rowValue ?? 0);
        if (min !== "" && !isNaN(Number(min)) && num < Number(min)) return false;
        if (max !== "" && !isNaN(Number(max)) && num > Number(max)) return false;
        return true;
      }

      return values.includes(String(rowValue ?? ""));
    });
  });

  return (
    <div className={styles.productsSection}>
      <div className={styles.header}>
        <h2 className={styles.title}>Featured Products</h2>
        <div className={styles.controls}>
          <SearchBar
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
          />
          <FilterButton
            filterGroups={featuredFilterGroups}
            onFilterChange={setActiveFilters}
          />
        </div>
      </div>

      <div className={styles.productsGrid}>
        {displayedProducts.length === 0 && !isLoading ? (
          <p className={styles.emptyState}>No products available</p>
        ) : (
          displayedProducts.map((product) => (
            <ProductCard key={product.id} {...product} cartQty={cartQtyMap[product.id ?? 0] ?? 0} />
          ))
        )}
      </div>

      <div ref={sentinelRef} className={styles.sentinel} />
      {isLoading && <p className={styles.loadingMore}>Loading...</p>}
    </div>
  );
}
