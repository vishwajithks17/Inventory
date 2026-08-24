import { useState, useEffect } from "react";
import styles from "./ProductCard.module.scss";
import { PRODUCT_PLACEHOLDER } from "../../assets/icons";
import type { Item } from "../../api";
import { useAuth } from "../../context/AuthContext";
import { customerApi } from "../../lib/api-client";

interface ProductCardProps extends Item {
  cartQty: number;
}

export function ProductCard({ id, name, price, preSignedUrl, category, quantity, cartQty }: Readonly<ProductCardProps>) {
  const inStock = quantity > 0;
  const { user } = useAuth();
  const [qty, setQty] = useState(cartQty);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setQty(cartQty);
  }, [cartQty]);

  const changeQty = async (delta: number) => {
    if (!id || !user?.id) return;
    if (delta > 0 && !inStock) return;
    setLoading(true);
    try {
      await customerApi.addToCart(parseInt(user.id, 10), id, delta);
      setQty((q) => Math.max(0, q + delta));
      window.dispatchEvent(new Event("cartUpdated"));
    } catch (err) {
      console.error("Failed to update cart", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.card}>
      <div className={styles.imageContainer}>
        <img
          src={preSignedUrl || PRODUCT_PLACEHOLDER}
          alt={name}
          className={styles.image}
          loading="lazy"
          decoding="async"
          onError={(e) => e.currentTarget.src = PRODUCT_PLACEHOLDER}
        />
        {!inStock && <div className={styles.outOfStock}>Out of Stock</div>}
      </div>
      <div className={styles.content}>
        <span className={styles.category}>{category}</span>
        <h3 className={styles.name}>{name}</h3>
        <div className={styles.footer}>
          <span className={styles.price}>
            ₹{price.toFixed(2)}
          </span>
          <div className={styles.actionWrapper}>
            <button
              className={`${styles.addButton}${qty > 0 ? ` ${styles.hidden}` : ""}`}
              disabled={!inStock || loading}
              tabIndex={qty > 0 ? -1 : 0}
              onClick={() => changeQty(1)}
            >
              {loading && qty === 0 ? "Adding..." : inStock ? "Add to Cart" : "Unavailable"}
            </button>
            <div
              className={`${styles.qtyControl}${qty === 0 ? ` ${styles.hidden}` : ""}`}
              aria-hidden={qty === 0}
            >
              <button className={styles.qtyBtn} onClick={() => changeQty(-1)} disabled={loading} tabIndex={qty === 0 ? -1 : 0}>−</button>
              <span className={styles.qtyDisplay}>{qty}</span>
              <button className={styles.qtyBtn} onClick={() => changeQty(1)} disabled={loading || !inStock || qty >= quantity} tabIndex={qty === 0 ? -1 : 0}>+</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
