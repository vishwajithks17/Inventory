import { useState } from "react";
import {
  DownloadIcon,
  PlusIcon,
  DollarIcon,
  ShoppingBagIcon,
  AlertTriangleIcon,
  UsersIcon,
} from "../../assets/icons";
import styles from "./Dashboard.module.scss";
import { RecentOrders } from "./RecentOrders";
import { InventorySection } from "./InventorySection";
import { AddProductModal } from "./AddProductModal";

interface StatTileProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  color: string;
}

function StatTile({ title, value, icon, color }: Readonly<StatTileProps>) {
  return (
    <div className={styles.statTile}>
      <div className={styles.iconWrapper} style={{ backgroundColor: color }}>
        {icon}
      </div>
      <div className={styles.statContent}>
        <h3 className={styles.statTitle}>{title}</h3>
        <p className={styles.statValue}>{value}</p>
      </div>
    </div>
  );
}

export function Dashboard() {
  const [selectedSection, setSelectedSection] = useState("Inventory");
  const [modalOpen, setModalOpen] = useState(false);
  const [inventoryRefreshKey, setInventoryRefreshKey] = useState(0);

  // Mock data - replace with API calls later
  const stats = {
    totalRevenue: "₹1,24,500",
    totalOrders: 156,
    lowStockItems: 8,
    activeCustomers: 342,
  };

  const handleDownloadReport = () => {
    console.log("Download report clicked");
  };

  const handleAddProduct = () => {
    setModalOpen(true);
  };

  const handleModalClose = () => {
    setModalOpen(false);
  }

  return (
    <div className={styles.dashboardContainer}>
      <div className={styles.header}>
        <div className={styles.titleSection}>
          <h1 className={styles.title}>Dashboard</h1>
          <p className={styles.subtitle}>Overview of your store's performance</p>
        </div>
        <div className={styles.buttonGroup}>
          <button
            className={styles.secondaryButton}
            onClick={handleDownloadReport}
          >
            <DownloadIcon />
            Download Report
          </button>
          <button className={styles.primaryButton} onClick={handleAddProduct}>
            <PlusIcon />
            Add Product
          </button>
        </div>
      </div>

      <div className={styles.statsGrid}>
        <StatTile
          title="Total Revenue"
          value={stats.totalRevenue}
          color="#10b981"
          icon={<DollarIcon />}
        />
        <StatTile
          title="Total Orders"
          value={stats.totalOrders}
          color="#3b82f6"
          icon={<ShoppingBagIcon />}
        />
        <StatTile
          title="Low Stock Items"
          value={stats.lowStockItems}
          color="#f59e0b"
          icon={<AlertTriangleIcon />}
        />
        <StatTile
          title="Active Customers"
          value={stats.activeCustomers}
          color="#8b5cf6"
          icon={<UsersIcon />}
        />
      </div>

      <div className={styles.sectionSelector}>
        <button
          className={`${styles.sectionButton} ${
            selectedSection === "Inventory" ? styles.active : ""
          }`}
          onClick={() => setSelectedSection("Inventory")}
        >
          Inventory Management
        </button>
        <button
          className={`${styles.sectionButton} ${
            selectedSection === "Orders" ? styles.active : ""
          }`}
          onClick={() => setSelectedSection("Orders")}
        >
          Recent Orders
        </button>
      </div>

      {selectedSection === "Inventory" && <InventorySection refreshKey={inventoryRefreshKey} />}
      {selectedSection === "Orders" && <RecentOrders />}

      {<AddProductModal isOpen={modalOpen} onClose={handleModalClose} onSuccess={() => setInventoryRefreshKey((k) => k + 1)} />}

    </div>
  );
}
