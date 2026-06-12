import { useView } from "../Container/HomePage";
import { Banner } from "./Banner";
import { FeaturedProductsSection } from "../Products/FeaturedProductsSection";
import { Dashboard } from "../Dashboard/Dashboard";
import { OrdersPage } from "../Orders/OrdersPage";
import styles from "./Content.module.scss";

export function Content() {
  const { selectedView } = useView();

  return (
    <div className={styles.contentContainer}>
      {selectedView === "Shop" && (
        <>
          <Banner />
          <FeaturedProductsSection />
        </>
      )}
      {selectedView === "Dashboard" && <Dashboard />}
      {selectedView === "Orders" && <OrdersPage />}
    </div>
  );
}
