import { memo, useState } from "react";
import { DataTable } from "../Common";
import type { Column } from "../Common";
import type { FilterGroup } from "../Common/FilterButton";
import styles from "./RecentOrders.module.scss";

interface Order {
  id: string;
  customer: string;
  date: string;
  item: string;
  status: "Pending" | "Processing" | "Shipped" | "Delivered" | "Cancelled";
  total: number;
}

const mockOrders: Order[] = [
  {
    id: "#ORD-001",
    customer: "John Doe",
    date: "2026-03-04",
    item: "Professional Hammer Set",
    status: "Delivered",
    total: 1299.99,
  },
  {
    id: "#ORD-002",
    customer: "Jane Smith",
    date: "2026-03-03",
    item: "Electric Drill Machine",
    status: "Shipped",
    total: 4599.99,
  },
  {
    id: "#ORD-003",
    customer: "Robert Johnson",
    date: "2026-03-03",
    item: "Heavy Duty Wrench Kit",
    status: "Processing",
    total: 2499.99,
  },
  {
    id: "#ORD-004",
    customer: "Emily Davis",
    date: "2026-03-02",
    item: "Screwdriver Set 20pcs",
    status: "Pending",
    total: 799.99,
  },
  {
    id: "#ORD-005",
    customer: "Michael Brown",
    date: "2026-03-02",
    item: "Tool Box Premium",
    status: "Delivered",
    total: 3299.99,
  },
  {
    id: "#ORD-006",
    customer: "Sarah Wilson",
    date: "2026-03-01",
    item: "Safety Goggles Pro",
    status: "Cancelled",
    total: 499.99,
  },
  {
    id: "#ORD-007",
    customer: "David Martinez",
    date: "2026-03-01",
    item: "Measuring Tape 5M",
    status: "Delivered",
    total: 299.99,
  },
  {
    id: "#ORD-008",
    customer: "Lisa Anderson",
    date: "2026-02-29",
    item: "Pliers Multi-Purpose",
    status: "Shipped",
    total: 599.99,
  },
  {
    id: "#ORD-009",
    customer: "Chris Taylor",
    date: "2026-02-28",
    item: "Safety Helmet",
    status: "Delivered",
    total: 1499.99,
  },
  {
    id: "#ORD-010",
    customer: "Amanda White",
    date: "2026-02-28",
    item: "Circular Saw Blade",
    status: "Processing",
    total: 899.99,
  },
  {
    id: "#ORD-011",
    customer: "James Harris",
    date: "2026-02-27",
    item: "Work Gloves",
    status: "Pending",
    total: 199.99,
  },
  {
    id: "#ORD-012",
    customer: "Patricia Clark",
    date: "2026-02-27",
    item: "Allen Key Set",
    status: "Delivered",
    total: 349.99,
  },
];

function getStatusColor(status: Order["status"]) {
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

const columns: Column<Order>[] = [
  {
    header: "Order ID",
    accessor: "id",
    render: (value) => <span className={styles.orderId}>{value}</span>,
  },
  {
    header: "Customer",
    accessor: "customer",
    render: (value) => <span className={styles.customerName}>{value}</span>,
  },
  {
    header: "Date",
    accessor: "date",
    render: (value) => formatDate(value),
  },
  {
    header: "Item",
    accessor: "item",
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
    accessor: "total",
    render: (value) => (
      <span className={styles.total}>₹{value.toFixed(2)}</span>
    ),
  },
];

export const RecentOrders = memo(function RecentOrders() {
  const [orders, setOrders] = useState(mockOrders);

  const handleStatusChange = (orderId: string, newStatus: Order["status"]) => {
    setOrders((prevOrders) =>
      prevOrders.map((order) =>
        order.id === orderId ? { ...order, status: newStatus } : order
      )
    );
  };

  const renderMenu = (order: Order, closeMenu: () => void) => (
    <>
      <div className={styles.menuHeader}>Update Status</div>
      <button
        onClick={() => {
          handleStatusChange(order.id, "Pending");
          closeMenu();
        }}
        className={styles.menuItem}
      >
        Pending
      </button>
      <button
        onClick={() => {
          handleStatusChange(order.id, "Processing");
          closeMenu();
        }}
        className={styles.menuItem}
      >
        Processing
      </button>
      <button
        onClick={() => {
          handleStatusChange(order.id, "Shipped");
          closeMenu();
        }}
        className={styles.menuItem}
      >
        Shipped
      </button>
      <button
        onClick={() => {
          handleStatusChange(order.id, "Delivered");
          closeMenu();
        }}
        className={styles.menuItem}
      >
        Delivered
      </button>
      <button
        onClick={() => {
          handleStatusChange(order.id, "Cancelled");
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
      searchPlaceholder="Search orders..."
      itemsPerPage={5}
      getRowKey={(order) => order.id}
      filterGroups={filterGroups}
    />
  );
});
