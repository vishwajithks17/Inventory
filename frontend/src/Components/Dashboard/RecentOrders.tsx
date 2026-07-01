import { memo, useEffect, useState } from "react";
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

export const RecentOrders = memo(function RecentOrders() {
  const [orders, setOrders] = useState<OrderSummary[]>([]);

  useEffect(() => {
    adminApi.getOrders(1, 5, undefined)
      .then((res) => setOrders(res.data))
      .catch((err) => console.log(err));
  },[])

  const handleStatusChange = (trackingNumber: string, newStatus: OrderSummary["status"]) => {
    setOrders((prevOrders) =>
      prevOrders.map((order) =>
        order.trackingNumber === trackingNumber ? { ...order, status: newStatus } : order
      )
    );
  };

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
      itemsPerPage={5}
      getRowKey={(order) => order.trackingNumber}
      filterGroups={filterGroups}
    />
  );
});
