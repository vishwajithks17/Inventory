import { memo, useEffect, useState, useCallback } from "react";
import { DataTable } from "../Common";
import type { Column } from "../Common";
import type { FilterGroup } from "../Common/FilterButton";
import styles from "./RecentOrders.module.scss";
import { adminApi } from "../../lib/api-client";
import type { OrderSummary } from "../../api";

type PaymentMethod = "UPI" | "Card" | "Net Banking" | "Wallet" | "COD";

function getStatusColor(status: OrderSummary["status"]) {
  switch (status) {
    case "Delivered":
      return styles.statusDelivered;
    case "Shipped":
      return styles.statusShipped;
    case "Processing":
      return styles.statusProcessing;
    case "Pending":
      return styles.statusPending;
    case "Cancelled":
      return styles.statusCancelled;
    default:
      return "";
  }
}

function formatDate(dateString: string) {
  const date = new Date(dateString);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function renderOrderItems(order: OrderSummary) {
  return (
    <>
      <table className={styles.itemsTable}>
        <thead>
          <tr>
            <th>Item</th>
            <th>Qty</th>
            <th>Unit Price</th>
            <th>Subtotal</th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((item, i) => (
            <tr key={i}>
              <td>{item.name}</td>
              <td>{item.quantity}</td>
              <td>₹{item.price.toFixed(2)}</td>
              <td>₹{(item.price * item.quantity).toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className={styles.itemCards}>
        {order.items.map((item, i) => (
          <div key={i} className={styles.itemCard}>
            <div className={styles.itemCardName}>{item.name}</div>
            <div className={styles.itemCardMeta}>
              Qty: {item.quantity} &nbsp;·&nbsp; ₹{item.price.toFixed(2)} × {item.quantity} = ₹{(item.price * item.quantity).toFixed(2)}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

const columns: Column<OrderSummary>[] = [
  {
    header: "Order ID",
    accessor: "trackingNumber",
    render: (value) => <span className={styles.orderId}>{value}</span>,
  },
  {
    header: "Customer",
    accessor: "customerName",
    render: (value) => <span className={styles.customerName}>{value}</span>,
  },
  {
    header: "Date",
    accessor: "purchaseDate",
    render: (value) => formatDate(value),
  },
  {
    header: "Payment",
    accessor: "paymentMethod",
    render: (value: PaymentMethod) => value,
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
    header: "Total",
    accessor: "totalAmount",
    render: (value) => (
      <span className={styles.total}>₹{value.toFixed(2)}</span>
    ),
  },
];

const PAGE_SIZE = 5;

export const RecentOrders = memo(function RecentOrders() {
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilters, setActiveFilters] = useState<Record<string, string[]>>({});

  const fetchOrders = useCallback((pageNum: number, query?: string, filters: Record<string, string[]> = {}) => {
    const statuses = filters.status?.length ? filters.status : undefined;
    const dateRange = filters.date;
    const dateFrom = dateRange?.[0] && dateRange[0] !== "" ? dateRange[0] : undefined;
    const dateTo = dateRange?.[1] && dateRange[1] !== "" ? dateRange[1] : undefined;
    const amountRange = filters.total;
    const minAmount = amountRange?.[0] && amountRange[0] !== "" ? Number(amountRange[0]) : undefined;
    const maxAmount = amountRange?.[1] && amountRange[1] !== "" ? Number(amountRange[1]) : undefined;

    adminApi.getOrders(pageNum, PAGE_SIZE, query || undefined, statuses, dateFrom, dateTo, minAmount, maxAmount)
      .then((res) => {
        setOrders(res.data);
        setHasMore(res.data.length === PAGE_SIZE);
      })
      .catch((err) => console.error("Failed to get Order details", err));
  }, []);

  useEffect(() => {
    fetchOrders(0, searchQuery || undefined, activeFilters);
  }, [searchQuery]);

  const handleFilterChange = useCallback((filters: Record<string, string[]>) => {
    setActiveFilters(filters);
    setPage(0);
    fetchOrders(0, searchQuery || undefined, filters);
  }, [fetchOrders, searchQuery]);

  const handleStatusChange = (trackingNumber: string, newStatus: OrderSummary["status"]) => {
    adminApi.updateOrderStatus(trackingNumber, newStatus)
      .then(() => setOrders((prevOrders) =>
      prevOrders.map((order) =>
        order.trackingNumber === trackingNumber ? { ...order, status: newStatus } : order
      )
    )).catch((err) => console.log(err));
  };

  const handlePageChange = useCallback((newPage: number) => {
    setPage(newPage);
    fetchOrders(newPage, searchQuery || undefined, activeFilters);
  }, [fetchOrders, searchQuery, activeFilters]);


  const renderMenu = (order: OrderSummary, closeMenu: () => void) => (
    <>
      <div className={styles.menuHeader}>Update Status</div>
      <button
        onClick={() => {
          handleStatusChange(order.trackingNumber, "Pending");
          closeMenu();
        }}
        className={styles.menuItem}
      >
        Pending
      </button>
      <button
        onClick={() => {
          handleStatusChange(order.trackingNumber, "Processing");
          closeMenu();
        }}
        className={styles.menuItem}
      >
        Processing
      </button>
      <button
        onClick={() => {
          handleStatusChange(order.trackingNumber, "Shipped");
          closeMenu();
        }}
        className={styles.menuItem}
      >
        Shipped
      </button>
      <button
        onClick={() => {
          handleStatusChange(order.trackingNumber, "Delivered");
          closeMenu();
        }}
        className={styles.menuItem}
      >
        Delivered
      </button>
      <button
        onClick={() => {
          handleStatusChange(order.trackingNumber, "Cancelled");
          closeMenu();
        }}
        className={`${styles.menuItem} ${styles.cancelButton}`}
      >
        Cancelled
      </button>
    </>
  );

  const filterGroups: FilterGroup[] = [
    {
      key: "status",
      label: "Status",
      type: "checkbox",
      options: [
        { label: "Pending", value: "Pending" },
        { label: "Processing", value: "Processing" },
        { label: "Shipped", value: "Shipped" },
        { label: "Delivered", value: "Delivered" },
        { label: "Cancelled", value: "Cancelled" },
      ],
    },
    {
      key: "date",
      label: "Date Range",
      type: "date-range",
    },
    {
      key: "total",
      label: "Price Range",
      type: "number-range",
      prefix: "₹",
      min: 0,
      max: 5000,
      step: 100,
    },
  ];

  return (
    <DataTable
      title="Recent Orders"
      subtitle="Track and manage customer orders"
      columns={columns}
      data={orders}
      renderMenu={renderMenu}
      renderExpanded={renderOrderItems}
      searchPlaceholder="Search orders..."
      getRowKey={(order) => order.trackingNumber}
      filterGroups={filterGroups}
      onSearch={setSearchQuery}
      searchMode="enter"
      onFilterChange={handleFilterChange}
      externalPagination={{ page, hasMore, onPageChange: handlePageChange }}
    />
  );
});
