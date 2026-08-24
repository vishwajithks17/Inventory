import { memo, useCallback, useEffect, useRef, useState } from "react";
import { DataTable, Modal } from "../Common";
import type { Column } from "../Common";
import type { FilterGroup } from "../Common/FilterButton";
import { EditIcon, TrashIcon, PRODUCT_PLACEHOLDER } from "../../assets/icons";
import styles from "./InventorySection.module.scss";
import { adminApi } from "../../lib/api-client";
import type { Item } from "../../api";
import { EditProductModal } from "./EditProductModal";

function getStatusColor(status: Item["status"]) {
  switch (status) {
    case "In Stock":
      return styles.statusInStock;
    case "Out of Stock":
      return styles.statusOutOfStock;
    case "Low Stock":
      return styles.statusLowStock;
    default:
      return "";
  }
}

const columns: Column<Item>[] = [
  {
    header: "Image",
    accessor: "preSignedUrl",
    render: (value, row) => (
      <img
        src={value || PRODUCT_PLACEHOLDER}
        alt={row.name}
        className={styles.productImage}
        onError={(e) => e.currentTarget.src = PRODUCT_PLACEHOLDER}
      />
    ),
  },
  {
    header: "Product",
    accessor: "name",
    render: (value) => <span className={styles.productName}>{value}</span>,
  },
  {
    header: "Category",
    accessor: "category",
  },
  {
    header: "Status",
    accessor: "status",
    render: (value) => (
      <span className={`${styles.statusBadge} ${getStatusColor(value)}`}>
        {value}
      </span>
    ),
  },
  {
    header: "Price",
    accessor: "price",
    render: (value) => (
      <span className={styles.price}>₹{value.toFixed(2)}</span>
    ),
  },
  {
    header: "Stock",
    accessor: "quantity",
    render: (value) => <span className={styles.stock}>{value}</span>,
  },
];


const inventoryFilterGroups: FilterGroup[] = [
  {
    key: "status",
    label: "Status",
    type: "checkbox",
    options: [
      { label: "In Stock", value: "In Stock" },
      { label: "Low Stock", value: "Low Stock" },
      { label: "Out of Stock", value: "Out of Stock" },
    ],
  },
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

const PAGE_SIZE = 5;

export const InventorySection = memo(function InventorySection({ refreshKey }: Readonly<{ refreshKey?: number }>) {

  const [inventory, setInventory] = useState<Item[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilters, setActiveFilters] = useState<Record<string, string[]>>({});
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Item | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [productToDelete, setProductToDelete] = useState<Item | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const isFirstRender = useRef(true);

  const fetchInventory = useCallback((query?: string, filters: Record<string, string[]> = {}, pageNum = 0) => {
    const categories = filters.category?.length ? filters.category : undefined;
    const statuses = filters.status?.length ? filters.status : undefined;
    const priceRange = filters.price;
    const minPrice = priceRange?.[0] && priceRange[0] !== "" ? Number(priceRange[0]) : undefined;
    const maxPrice = priceRange?.[1] && priceRange[1] !== "" ? Number(priceRange[1]) : undefined;

    adminApi.getInventory(pageNum, PAGE_SIZE, query || undefined, categories, statuses, minPrice, maxPrice)
      .then((res) => {
        setInventory(res.data);
        setHasMore(res.data.length === PAGE_SIZE);
      })
      .catch((err) => console.error("Failed to get Inventory details", err));
  }, []);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      fetchInventory(undefined, {}, 0);
      return;
    }
    const timer = setTimeout(() => {
      setPage(0);
      fetchInventory(searchQuery, activeFilters, 0);
    }, 300);
    return () => clearTimeout(timer);
  }, [refreshKey, searchQuery, fetchInventory]);

  const handleFilterChange = useCallback((filters: Record<string, string[]>) => {
    setActiveFilters(filters);
    setPage(0);
    fetchInventory(searchQuery || undefined, filters, 0);
  }, [fetchInventory, searchQuery]);

  const handlePageChange = useCallback((newPage: number) => {
    setPage(newPage);
    fetchInventory(searchQuery || undefined, activeFilters, newPage);
  }, [fetchInventory, searchQuery, activeFilters]);

  const handleConfirmDelete = useCallback(async () => {
    if (!productToDelete?.id) return;
    try {
      await adminApi.deleteItemFromInventory(productToDelete.id);
      setIsDeleteOpen(false);
      setProductToDelete(null);
      fetchInventory(searchQuery || undefined, activeFilters, page);
    } catch (err) {
      console.error("Failed to delete product", err);
    }
  }, [productToDelete, fetchInventory, searchQuery, activeFilters, page]);

  const handleCancelDelete = useCallback(() => {
    setIsDeleteOpen(false);
    setProductToDelete(null);
  }, []);

  const renderMenu = useCallback((product: Item, closeMenu: () => void) => (
    <>
      <button
        onClick={() => {
          setSelectedProduct(product);
          setIsEditOpen(true);
          closeMenu();
        }}
        className={styles.menuItem}
      >
        <EditIcon />
        Edit
      </button>
      <button
        onClick={() => {
          setProductToDelete(product);
          setIsDeleteOpen(true);
          closeMenu();
        }}
        className={`${styles.menuItem} ${styles.deleteButton}`}
      >
        <TrashIcon />
        Delete
      </button>
    </>
  ), []);

  return (
    <>
      <DataTable
        title="Products"
        subtitle="Manage your product inventory and stock levels"
        columns={columns}
        data={inventory}
        renderMenu={renderMenu}
        searchPlaceholder="Search products..."
        getRowKey={(product) => String(product.id)}
        filterGroups={inventoryFilterGroups}
        onSearch={setSearchQuery}
        onFilterChange={handleFilterChange}
        externalPagination={{ page, hasMore, onPageChange: handlePageChange }}
      />
      <EditProductModal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        product={selectedProduct}
        onSaveSuccess={() => fetchInventory(searchQuery || undefined, activeFilters, page)}
      />
      <Modal
        isOpen={isDeleteOpen}
        onClose={handleCancelDelete}
        title="Delete Product"
        onOk={handleConfirmDelete}
        okText="Delete"
        cancelText="Cancel"
      >
        <p>Are you sure you want to delete <strong>{productToDelete?.name}</strong>? This action cannot be undone.</p>
      </Modal>
    </>
  );
});
