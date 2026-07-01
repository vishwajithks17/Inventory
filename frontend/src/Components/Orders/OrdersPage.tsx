import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { useView } from "../Container/HomePage";
import { customerApi } from "../../lib/api-client";
import type { OrderSummary } from "../../api";
import styles from "./OrdersPage.module.scss";

function useIsMobile(breakpoint = 768) {
  const mq = useMemo(
    () => typeof window !== "undefined" ? window.matchMedia(`(max-width: ${breakpoint}px)`) : null,
    [breakpoint]
  );
  const [isMobile, setIsMobile] = useState(() => mq?.matches ?? false);
  useEffect(() => {
    if (!mq) return;
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, [mq]);
  return isMobile;
}

function formatDate(iso: string | undefined) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function statusClass(status: string | undefined) {
  switch (status) {
    case "COMPLETED":   return styles.statusCompleted;
    case "IN_PROGRESS": return styles.statusInProgress;
    case "CANCELLED":   return styles.statusCancelled;
    case "SHIPPED":     return styles.statusShipped;
    case "REFUNDED":    return styles.statusRefunded;
    default:            return "";
  }
}

function statusLabel(status: string | undefined) {
  if (!status) return "—";
  return status.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());
}

export function OrdersPage() {
  const { user } = useAuth();
  const { onSelectedViewChange } = useView();
  const isMobile = useIsMobile();
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const userId = user?.id ? parseInt(user.id, 10) : null;

  const fetchOrders = useCallback(async () => {
    if (!userId || isNaN(userId)) return;
    setLoading(true);
    try {
      const res = await customerApi.getCustomerOrders(userId);
      setOrders(res.data);
    } catch {
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  const toggle = (id: number) => setExpandedId(prev => prev === id ? null : id);

  if (loading) {
    return (
      <div className={styles.page}>
        <div className={styles.loadingState}>Loading your orders…</div>
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className={styles.page}>
        <div className={styles.header}>
          <button className={styles.backBtn} onClick={() => onSelectedViewChange("Shop")}>← Back to Shop</button>
          <div className={styles.title}>My Orders</div>
          <div className={styles.subtitle}>Track and review your purchase history</div>
        </div>
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <span className={styles.cardTitle}>Order History</span>
          </div>
          <div className={styles.emptyState}>You haven't placed any orders yet.</div>
        </div>
      </div>
    );
  }

  const renderDetail = (order: OrderSummary, mobile = false) => (
    <div className={mobile ? styles.mobileDetail : styles.orderDetail}>
      <div className={styles.detailLabel}>Items ordered</div>
      <div className={styles.itemList}>
        {order.items?.map((item) => (
          <div key={item.itemId} className={styles.itemRow}>
            <div className={styles.itemDot} />
            <span className={styles.itemName}>{item.name}</span>
            <span className={styles.itemQty}>× {item.quantity}</span>
          </div>
        ))}
      </div>
      <div className={mobile ? styles.mobileDetailGrid : styles.detailMeta}>
        {order.shippingAddress && (
          <div className={styles.metaField}>
            <div className={styles.metaKey}>Shipping Address</div>
            <div className={styles.metaVal}>{order.shippingAddress}</div>
          </div>
        )}
        {order.paymentMethod && (
          <div className={styles.metaField}>
            <div className={styles.metaKey}>Payment</div>
            <div className={styles.metaVal}>{order.paymentMethod}</div>
          </div>
        )}
        {order.trackingNumber && (
          <div className={styles.metaField}>
            <div className={styles.metaKey}>Tracking No.</div>
            <div className={styles.metaValHighlight}>{order.trackingNumber}</div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <button className={styles.backBtn} onClick={() => onSelectedViewChange("Shop")}>← Back to Shop</button>
        <div className={styles.title}>My Orders</div>
        <div className={styles.subtitle}>Track and review your purchase history</div>
      </div>

      {isMobile ? (
        <div className={styles.mobileList}>
          {orders.map((order) => {
            const isOpen = expandedId === order.id;
            return (
              <div key={order.id} className={styles.mobileCard}>
                <div
                  className={`${styles.mobileCardHeader} ${isOpen ? styles.expanded : ""}`}
                  onClick={() => order.id != null && toggle(order.id)}
                >
                  <div className={styles.mobileLeft}>
                    <div className={styles.mobileOrderId}>#{order.trackingNumber}</div>
                    <div className={styles.mobileOrderDate}>{formatDate(order.purchaseDate?.toString())}</div>
                    <div className={styles.mobileOrderMeta}>
                      {order.items?.length ?? 0} item{(order.items?.length ?? 0) !== 1 ? "s" : ""} ·{" "}
                      <span className={`${styles.badge} ${statusClass(order.status)}`}>
                        {statusLabel(order.status)}
                      </span>
                    </div>
                  </div>
                  <div className={styles.mobileRight}>
                    <div className={styles.mobileTotal}>₹{order.totalAmount?.toFixed(2)}</div>
                    <div className={`${styles.mobileChevron} ${isOpen ? styles.open : ""}`}>▼</div>
                  </div>
                </div>
                {isOpen && renderDetail(order, true)}
              </div>
            );
          })}
        </div>
      ) : (
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <span className={styles.cardTitle}>Order History</span>
            <span className={styles.orderCount}>{orders.length} order{orders.length !== 1 ? "s" : ""}</span>
          </div>
          {orders.map((order) => {
            const isOpen = expandedId === order.id;
            return (
              <div key={order.id} className={styles.orderRow}>
                <div
                  className={`${styles.orderSummary} ${isOpen ? styles.expanded : ""}`}
                  onClick={() => order.id != null && toggle(order.id)}
                >
                  <span className={styles.orderId}>#{order.trackingNumber}</span>
                  <span className={styles.orderDate}>{formatDate(order.purchaseDate?.toString())}</span>
                  <span className={styles.orderItemCount}>
                    {order.items?.length ?? 0} item{(order.items?.length ?? 0) !== 1 ? "s" : ""}
                  </span>
                  <span className={`${styles.badge} ${statusClass(order.status)}`}>
                    {statusLabel(order.status)}
                  </span>
                  <span className={styles.orderTotal}>₹{order.totalAmount?.toFixed(2)}</span>
                  <span className={`${styles.chevron} ${isOpen ? styles.open : ""}`}>▼</span>
                </div>
                {isOpen && renderDetail(order)}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
