import { useView } from "../Container/HomePage";
import styles from "./Topbar.module.scss";
import { ShopIcon, AdminIcon } from "../../assets/icons";

export function Selector({ onSelect }: Readonly<{ onSelect?: () => void }>) {
  const { selectedView, onSelectedViewChange } = useView();

  const handleClick = (view: string) => {
    onSelectedViewChange(view);
    onSelect?.();
  }

  return(
    <div className={styles.selectorContainer}>
      <button
        className={`${styles.selectorButton} ${styles.leftButton} ${selectedView === 'Shop' ? styles.active : ''}`}
        onClick={() => handleClick('Shop')}
      >
        <ShopIcon />
        Shop
      </button>
      <button
        className={`${styles.selectorButton} ${styles.rightButton} ${selectedView === 'Admin' ? styles.active : ''}`}
        onClick={() => handleClick('Admin')}
      >
        <AdminIcon />
        Admin
      </button>
    </div>
  )
}