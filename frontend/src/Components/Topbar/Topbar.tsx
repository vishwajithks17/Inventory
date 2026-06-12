import { Logo } from "./Logo";
import styles from "./Topbar.module.scss";
import { Selector } from "./Selector";
import { RightSection } from "./RightSection";
import { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import { useView } from "../Container/HomePage";

export function Topbar() {
  const { isAdmin, logout } = useAuth();
  const { onSelectedViewChange } = useView();
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth > 768 && showMobileMenu) {
        setShowMobileMenu(false);
      }
    };

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, [showMobileMenu]);

  const handleLogout = () => {
    logout();
    setShowMobileMenu(false);
    // Redirect to login page when implemented
    // window.location.href = "/login";
  };

  return(
    <>
      <div className={styles.topbar}>
        <div className={styles.topbarContent}>
          <Logo className={styles.logo} />

          {isAdmin && (
            <div className={styles.desktopOnly}>
              <Selector />
            </div>
          )}

          <RightSection
            showMobileMenu={showMobileMenu}
            setShowMobileMenu={setShowMobileMenu}
          />
        </div>
      </div>

      {/* Mobile Menu */}
      {showMobileMenu && (
        <div className={styles.mobileMenu}>
          <div className={styles.mobileMenuContent}>
            {isAdmin && (
              <div className={styles.mobileSection}>
                <h3>View As</h3>
                <Selector onSelect={() => setShowMobileMenu(false)} />
              </div>
            )}
            <div className={styles.mobileSection}>
              <h3>Account</h3>
              <a href="#profile" onClick={() => setShowMobileMenu(false)}>Profile</a>
              {!isAdmin && (
                <button onClick={() => { onSelectedViewChange("Orders"); setShowMobileMenu(false); }}>
                  My Orders
                </button>
              )}
              <button onClick={handleLogout}>Logout</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}