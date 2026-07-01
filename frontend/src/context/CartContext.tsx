import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useAuth } from "./AuthContext";
import { customerApi } from "../lib/api-client";

interface CartContextType {
  cartCount: number;
  cartQtyMap: Record<number, number>;
  refreshCart: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const { user, isAuthenticated } = useAuth();
  const [cartQtyMap, setCartQtyMap] = useState<Record<number, number>>({});

  const refreshCart = useCallback(() => {
    if (!user?.id) return;
    const userId = parseInt(user.id, 10);
    if (isNaN(userId)) return;
    customerApi.getCart(userId)
      .then((res) => {
        const map: Record<number, number> = {};
        res.data?.items?.forEach((item) => {
          if (item.id != null) map[item.id] = item.quantity ?? 0;
        });
        setCartQtyMap(map);
      })
      .catch(() => {});
  }, [user?.id]);

  useEffect(() => {
    if (isAuthenticated && user?.id) {
      refreshCart();
    } else {
      setCartQtyMap({});
    }
  }, [isAuthenticated, user?.id, refreshCart]);

  useEffect(() => {
    window.addEventListener("cartUpdated", refreshCart);
    return () => window.removeEventListener("cartUpdated", refreshCart);
  }, [refreshCart]);

  const cartCount = useMemo(
    () => Object.values(cartQtyMap).reduce((sum, qty) => sum + qty, 0),
    [cartQtyMap]
  );

  const value = useMemo(
    () => ({ cartCount, cartQtyMap, refreshCart }),
    [cartCount, cartQtyMap, refreshCart]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
