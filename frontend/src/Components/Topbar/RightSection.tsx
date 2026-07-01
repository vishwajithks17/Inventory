import { useState, useRef, useEffect } from "react";
import styles from "./Topbar.module.scss";
import { CartIcon, UserIcon } from "../../assets/icons";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";
import { useView } from "../Container/HomePage";
import { CartModal } from "../Cart/CartModal";
import { OrderSuccessModal } from "../Cart/OrderSuccessModal";

interface RightSectionProps {
  showMobileMenu: boolean;
  setShowMobileMenu: (show: boolean) => void;
}

export function RightSection({ showMobileMenu, setShowMobileMenu }: Readonly<RightSectionProps>) {
  const { logout, user, isAdmin } = useAuth();
  const { cartCount } = useCart();
  const { onSelectedViewChange } = useView();
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (!dropdownRef.current?.contains(event.target as Node)) {
        setShowUserDropdown(false);
      }
    };

    if (showUserDropdown) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [showUserDropdown]);

  const handleLogout = () => {
    logout();
    setShowUserDropdown(false);
  };

  return (
    <div className={styles.rightSection}>
      <button className={styles.cartButton} aria-label="Shopping cart" onClick={() => setIsCartOpen(true)}>
        <CartIcon width={24} height={24} />
        {cartCount > 0 && (
          <span className={styles.cartBadge}>{cartCount > 99 ? "99+" : cartCount}</span>
        )}
      </button>

      {/* Desktop User Dropdown */}
      <div className={`${styles.userDropdown} ${styles.desktopOnly}`} ref={dropdownRef}>
        <button
          className={styles.userButton}
          onClick={() => setShowUserDropdown(!showUserDropdown)}
          aria-label="User menu"
        >
          <UserIcon width={24} height={24} />
        </button>
        {showUserDropdown && (
          <div className={styles.dropdownMenu}>
            {user && <div className={styles.userName}>{user.username}</div>}
            <a href="#profile">Profile</a>
            {!isAdmin && (
              <button onClick={() => { onSelectedViewChange("Orders"); setShowUserDropdown(false); }}>
                My Orders
              </button>
            )}
            <button onClick={handleLogout}>Logout</button>
          </div>
        )}
      </div>

      {/* Mobile Hamburger Menu */}
      <button
        className={`${styles.hamburgerButton} ${styles.mobileOnly}`}
        onClick={() => setShowMobileMenu(!showMobileMenu)}
        aria-label="Menu"
      >
        <span className={`${styles.hamburgerLine} ${showMobileMenu ? styles.open : ''}`}></span>
        <span className={`${styles.hamburgerLine} ${showMobileMenu ? styles.open : ''}`}></span>
        <span className={`${styles.hamburgerLine} ${showMobileMenu ? styles.open : ''}`}></span>
      </button>

      <CartModal
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        onPaymentSuccess={() => { setIsCartOpen(false); setShowSuccessModal(true); }}
      />

      <OrderSuccessModal
        isOpen={showSuccessModal}
        onClose={() => setShowSuccessModal(false)}
      />
    </div>
  );
}
