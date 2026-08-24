import { useCallback, useEffect, useState, useMemo } from "react";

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
import { Button, Input } from "antd";
import { Modal } from "../Common";
import { PRODUCT_PLACEHOLDER } from "../../assets/icons";
import styles from "./CartModal.module.scss";
import { useAuth } from "../../context/AuthContext";
import { customerApi } from "../../lib/api-client";
import type { Item, CheckoutRequest } from "../../api";
import { MapPickerOverlay, type DeliveryLocation } from "./MapPickerOverlay";

function loadRazorpay(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Razorpay"));
    document.head.appendChild(script);
  });
}

type Step = "cart" | "checkout";
type CheckoutForm = {
  shippingAddress: string;
  email: string;
  phoneNo: string | undefined;
  deliveryLat: number | null;
  deliveryLng: number | null;
  deliveryLabel: string;
};
type FormErrors = { shippingAddress?: string; deliveryLocation?: string; phoneNo?: string };
type ResponseState = { type: "success" | "error"; message: string } | null;

const EMPTY_FORM: CheckoutForm = {
  shippingAddress: "",
  email: "",
  phoneNo: undefined,
  deliveryLat: null,
  deliveryLng: null,
  deliveryLabel: "",
};

interface CartModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPaymentSuccess: () => void;
}

export function CartModal({ isOpen, onClose, onPaymentSuccess }: Readonly<CartModalProps>) {
  const { user, isAdmin } = useAuth();
  const [cartItems, setCartItems] = useState<Item[]>([]);
  const [loadingId, setLoadingId] = useState<number | null>(null);
  const [step, setStep] = useState<Step>("cart");
  const [form, setForm] = useState<CheckoutForm>(EMPTY_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [response, setResponse] = useState<ResponseState>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [priceOverrides, setPriceOverrides] = useState<Record<number, string>>({});
  const [qtyOverrides, setQtyOverrides] = useState<Record<number, string>>({});

  const isMobile = useIsMobile();
  const userId = user?.id ? parseInt(user.id, 10) : null;
  const effectivePrice = (item: Item) => {
    if (isAdmin && item.id != null && priceOverrides[item.id] !== undefined) {
      const v = parseFloat(priceOverrides[item.id]);
      return isNaN(v) ? item.price : v;
    }
    return item.price;
  };
  const effectiveQty = (item: Item) => {
    if (isAdmin && item.id != null && qtyOverrides[item.id] !== undefined) {
      const v = parseFloat(qtyOverrides[item.id]);
      return isNaN(v) ? item.quantity : v;
    }
    return item.quantity;
  };
  const total = cartItems.reduce((sum, item) => sum + effectivePrice(item) * effectiveQty(item), 0);

  const fetchCart = useCallback(async () => {
    if (!userId || isNaN(userId)) return;
    try {
      const res = await customerApi.getCart(userId);
      setCartItems(res.data.items ?? []);
    } catch {
      setCartItems([]);
    }
  }, [userId]);

  useEffect(() => {
    if (isOpen) fetchCart();
  }, [isOpen, fetchCart]);

  const handleClose = () => {
    onClose();
    setStep("cart");
    setForm(EMPTY_FORM);
    setErrors({});
    setResponse(null);
    setMapOpen(false);
    setPriceOverrides({});
    setQtyOverrides({});
  };

  const changeQty = async (item: Item, delta: number) => {
    if (!userId || item.id == null) return;
    setLoadingId(item.id);
    try {
      await customerApi.addToCart(userId, item.id, delta);
      setCartItems((prev) => {
        const newQty = item.quantity + delta;
        if (newQty <= 0) return prev.filter((i) => i.id !== item.id);
        return prev.map((i) => i.id === item.id ? { ...i, quantity: newQty } : i);
      });
      window.dispatchEvent(new Event("cartUpdated"));
    } catch (err) {
      console.error("Failed to add to cart", err);
    } finally {
      setLoadingId(null);
    }
  };

  const cartFooter = (
    <div className={styles.footer}>
      <div className={styles.totalRow}>
        <span className={styles.totalLabel}>Total</span>
        <span className={styles.totalAmount}>₹{total.toFixed(2)}</span>
      </div>
      <div className={styles.footerBtns}>
        <Button onClick={handleClose}>Close</Button>
        <Button type="primary" disabled={cartItems.length === 0} onClick={() => setStep("checkout")}>
          Proceed to Checkout
        </Button>
      </div>
    </div>
  );

  const checkoutFooter = (
    <div className={styles.footer}>
      {response && (
        <p className={`${styles.responseMsg} ${styles[response.type]}`}>{response.message}</p>
      )}
      <div className={styles.totalRow}>
        <span className={styles.totalLabel}>Order Total</span>
        <span className={styles.totalAmount}>₹{total.toFixed(2)}</span>
      </div>
      <div className={styles.footerBtns}>
        <Button onClick={handleClose}>Cancel</Button>
        <Button
          type="primary"
          loading={isSubmitting}
          disabled={isMobile && !form.deliveryLat}
          onClick={handlePlaceOrder}
        >
          Place Order
        </Button>
      </div>
      {isMobile && !form.deliveryLat && (
        <p style={{ fontSize: 12, color: "#94a3b8", textAlign: "center", margin: 0 }}>
          Pin your delivery location to continue
        </p>
      )}
    </div>
  );

  async function handlePlaceOrder() {
    const errs: FormErrors = {};
    if (!form.shippingAddress.trim()) errs.shippingAddress = "Shipping address is required";
    if (isAdmin && !form.phoneNo?.trim()) errs.phoneNo = "Phone number is required to contact the customer";
    if (isMobile && (!form.deliveryLat || !form.deliveryLng)) errs.deliveryLocation = "Delivery location is required";
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }
    if (!userId) return;

    setIsSubmitting(true);
    setResponse(null);
    try {
      const overridesPayload: CheckoutRequest["itemPriceOverrides"] = isAdmin
        ? Object.fromEntries(
            Object.entries(priceOverrides)
              .filter(([, v]) => v !== "" && !isNaN(parseFloat(v)))
              .map(([k, v]) => [k, parseFloat(v)])
          )
        : undefined;

      const { data: checkoutData } = await customerApi.checkout({
        userId,
        totalAmount: total,
        shippingAddress: form.shippingAddress,
        email: form.email || undefined,
        ...(isAdmin ? {phoneNo: form.phoneNo } : {}),
        ...(isMobile && form.deliveryLat ? {
          deliveryLatitude: form.deliveryLat,
          deliveryLongitude: form.deliveryLng!,
          deliveryLocationLabel: form.deliveryLabel,
        } : {}),
        ...(overridesPayload && Object.keys(overridesPayload).length > 0
          ? { itemPriceOverrides: overridesPayload }
          : {}),
        isAdminDriven: isAdmin
      });

      await loadRazorpay();
      setIsSubmitting(false);

      const rzp = new window.Razorpay({
        key: import.meta.env.VITE_RAZORPAY_KEY_ID as string,
        amount: checkoutData.amount,
        currency: checkoutData.currency,
        order_id: checkoutData.razorpayOrderId,
        name: "Inventory Store",
        prefill: { email: form.email || undefined, contact: form.phoneNo || undefined },
        handler: (paymentResponse) => {
          onClose();
          onPaymentSuccess();
          customerApi.confirmPayment({
            orderId: checkoutData.razorpayOrderId,
            paymentId: paymentResponse.razorpay_payment_id,
            signature: paymentResponse.razorpay_signature,
            userId: userId,
          }).then(() => {
            window.dispatchEvent(new Event("cartUpdated"));
          }).catch(console.error);
        },
        modal: {
          ondismiss: () => {
            setResponse({ type: "error", message: "Payment was cancelled." });
          },
        },
      });
      rzp.open();
    } catch {
      setResponse({ type: "error", message: "Failed to initiate payment. Please try again." });
      setIsSubmitting(false);
    }
  }

  const handleMapConfirm = (loc: DeliveryLocation) => {
    setForm((p) => ({ ...p, deliveryLat: loc.lat, deliveryLng: loc.lng, deliveryLabel: loc.label }));
    setErrors((p) => ({ ...p, deliveryLocation: undefined }));
    setMapOpen(false);
  };

  const openMap = () => {
    setErrors((p) => ({ ...p, deliveryLocation: undefined }));
    setMapOpen(true);
  };

  const handleChange = (e: any) => {
    var newPhoneNo = e.target.value;
    if (/^\d*$/.test(newPhoneNo) && newPhoneNo.length < 11) {
      setForm((p) => ({ ...p, phoneNo: newPhoneNo }));
    }
  }

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={handleClose}
        title={step === "cart" ? "Shopping Cart" : "Checkout"}
        subtitle={step === "cart" && cartItems.length > 0 ? `${cartItems.length} item${cartItems.length !== 1 ? "s" : ""}` : undefined}
        closable={false}
        footer={step === "cart" ? cartFooter : checkoutFooter}
        width={540}
      >
        {step === "cart" ? (
          cartItems.length === 0 ? (
            <div className={styles.emptyCart}><span>Your cart is empty</span></div>
          ) : (
            <div className={styles.cartList}>
              {cartItems.map((item) => (
                <div key={item.id} className={styles.cartItem}>
                  <img
                    src={item.preSignedUrl || PRODUCT_PLACEHOLDER}
                    alt={item.name}
                    className={styles.cartItemImage}
                    onError={(e) => (e.currentTarget.src = PRODUCT_PLACEHOLDER)}
                  />
                  <div className={styles.cartItemDetails}>
                    <div className={styles.cartItemName}>{item.name}</div>
                    <div className={styles.cartItemMeta}>{item.category}</div>
                  </div>
                  <div className={styles.cartItemRight}>
                    {isAdmin ? (
                      <div className={styles.cartItemPriceEdit}>
                        <span style={{ fontSize: 11, color: "#6b7280" }}>Unit price</span>
                        <Input
                          size="small"
                          prefix="₹"
                          style={{ width: 90 }}
                          value={item.id != null && priceOverrides[item.id] !== undefined
                            ? priceOverrides[item.id]
                            : String(item.price)}
                          onChange={(e) => item.id != null && setPriceOverrides(p => ({ ...p, [item.id!]: e.target.value }))}
                        />
                        <span style={{ fontSize: 11, color: "#6b7280" }}>= ₹{(effectivePrice(item) * effectiveQty(item)).toFixed(2)}</span>
                      </div>
                    ) : (
                      <div className={styles.cartItemPrice}>
                        {item.baseUnit ? `${item.quantity} ${item.baseUnit.toLowerCase()} × ₹${effectivePrice(item).toFixed(2)} = ` : ""}
                        ₹{(effectivePrice(item) * effectiveQty(item)).toFixed(2)}
                      </div>
                    )}
                    {isAdmin ? (
                      <div className={styles.cartItemPriceEdit}>
                        <span style={{ fontSize: 11, color: "#6b7280" }}>Qty</span>
                        <Input
                          size="small"
                          style={{ width: 90 }}
                          suffix={item.baseUnit ? item.baseUnit.toLowerCase() : undefined}
                          value={item.id != null && qtyOverrides[item.id] !== undefined
                            ? qtyOverrides[item.id]
                            : String(item.quantity)}
                          onChange={(e) => item.id != null && setQtyOverrides(p => ({ ...p, [item.id!]: e.target.value }))}
                          onBlur={() => {
                            if (item.id == null) return;
                            const current = effectiveQty(item);
                            const delta = current - item.quantity;
                            if (delta !== 0) changeQty(item, delta);
                            setQtyOverrides(p => { const n = { ...p }; delete n[item.id!]; return n; });
                          }}
                        />
                      </div>
                    ) : (
                      <div className={styles.cartItemQtyControl}>
                        <button
                          className={styles.cartItemQtyBtn}
                          onClick={() => changeQty(item, -1)}
                          disabled={loadingId === item.id}
                        >−</button>
                        <span className={styles.cartItemQtyDisplay}>{item.quantity}</span>
                        <button
                          className={styles.cartItemQtyBtn}
                          onClick={() => changeQty(item, 1)}
                          disabled={loadingId === item.id}
                        >+</button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )
        ) : (
          <div>
            <button className={styles.backBtn} onClick={() => { setStep("cart"); setErrors({}); setResponse(null); }}>
              ← Back to Cart
            </button>
            <div className={styles.form}>
              <div className={styles.field}>
                <label className={styles.label}>
                  <span>Shipping Address <span style={{ color: "#ef4444" }}>*</span></span>
                  <Input.TextArea
                    rows={3}
                    placeholder="Enter your full shipping address"
                    value={form.shippingAddress}
                    status={errors.shippingAddress ? "error" : ""}
                    onChange={(e) => {
                      setErrors((p) => ({ ...p, shippingAddress: undefined }));
                      setForm((p) => ({ ...p, shippingAddress: e.target.value }));
                    }}
                  />
                </label>
                {errors.shippingAddress && <span className={styles.fieldError}>{errors.shippingAddress}</span>}
              </div>

              {isMobile && <div className={styles.field}>
                <span className={styles.label}>
                  <span>Delivery Location <span style={{ color: "#ef4444" }}>*</span></span>
                </span>
                {form.deliveryLat ? (
                  <div className={styles.deliveryConfirmed}>
                    <div className={`${styles.deliveryIcon} ${styles.deliveryIconGreen}`}>✅</div>
                    <div className={styles.deliveryText}>
                      <div className={styles.deliveryConfirmedLabel}>{form.deliveryLabel}</div>
                      <div className={styles.deliveryConfirmedCoords}>
                        {form.deliveryLat.toFixed(4)}° N, {form.deliveryLng?.toFixed(4)}° E
                      </div>
                    </div>
                    <button className={styles.deliveryChangeBtn} onClick={openMap}>Change</button>
                  </div>
                ) : mapOpen ? (
                  <div className={styles.deliveryActive}>
                    <div className={`${styles.deliveryIcon} ${styles.deliveryIconBlue}`}>🗺️</div>
                    <div className={styles.deliveryText}>
                      <div className={`${styles.deliveryTitle} ${styles.deliveryTitleBlue}`}>Map is open…</div>
                      <div className={styles.deliverySubtitle}>Drag the pin to your delivery location</div>
                    </div>
                  </div>
                ) : (
                  <button type="button" className={styles.deliveryUnpinned} onClick={openMap}>
                    <div className={styles.deliveryIcon}>📍</div>
                    <div className={styles.deliveryText}>
                      <div className={styles.deliveryTitle}>Pick on Map</div>
                      <div className={styles.deliverySubtitle}>Tap to pin your delivery location</div>
                    </div>
                    <span className={styles.deliveryChevron}>›</span>
                  </button>
                )}
                {errors.deliveryLocation && <span className={styles.fieldError}>{errors.deliveryLocation}</span>}
              </div>}

              <div className={styles.field}>
                <label className={styles.label}>
                  Email <span style={{ fontWeight: 400, color: "#6b7280" }}>(optional)</span>
                  <Input
                    type="email"
                    placeholder="Enter email address"
                    value={form.email}
                    onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                  />
                </label>
              </div>

              {isAdmin && <div className={styles.field}>
                <label className={styles.label}>
                  Phone No <span style={{ fontWeight: 400, color: "#6b7280" }} />
                  <Input
                    type="number"
                    placeholder="Enter the 10 digit customer phone number"
                    value={form.phoneNo}
                    onChange={handleChange}
                  />
                </label>
              </div>
              }
            </div>
          </div>
        )}
      </Modal>

      {isMobile && mapOpen && (
        <MapPickerOverlay
          initialLocation={
            form.deliveryLat
              ? { lat: form.deliveryLat, lng: form.deliveryLng!, label: form.deliveryLabel }
              : undefined
          }
          onConfirm={handleMapConfirm}
          onClose={() => setMapOpen(false)}
        />
      )}
    </>
  );
}
