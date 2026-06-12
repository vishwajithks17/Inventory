import { Modal, Button } from "antd";
import styles from "./OrderSuccessModal.module.scss";

interface OrderSuccessModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function OrderSuccessModal({ isOpen, onClose }: Readonly<OrderSuccessModalProps>) {
  return (
    <Modal
      open={isOpen}
      onCancel={onClose}
      footer={null}
      title={null}
      width={380}
      centered
      closable={false}
      transitionName=""
      maskTransitionName=""
      destroyOnHidden
      styles={{ body: { padding: 0 } }}
    >
      <div className={styles.container}>
        <div className={styles.iconWrap}>
          <svg className={styles.svg} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="successGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#4f46e5" />
                <stop offset="100%" stopColor="#10b981" />
              </linearGradient>
            </defs>
            <circle className={styles.circleBg} cx="50" cy="50" r="44" />
            <circle className={styles.circleProgress} cx="50" cy="50" r="44" />
            <polyline className={styles.checkmark} points="28,52 43,67 72,36" />
          </svg>

          <div className={styles.sparkles} aria-hidden="true">
            {Array.from({ length: 8 }).map((_, i) => (
              <span key={i} className={styles.sparkle} />
            ))}
          </div>
        </div>

        <h2 className={styles.title}>Order Placed!</h2>
        <p className={styles.subtitle}>Your order is confirmed and is being processed.</p>

        <div className={styles.btnWrap}>
          <Button
            type="primary"
            size="large"
            block
            onClick={onClose}
            style={{
              background: "linear-gradient(135deg, #4f46e5 0%, #6366f1 100%)",
              border: "none",
              height: 46,
              fontSize: 15,
              fontWeight: 600,
              borderRadius: 10,
            }}
          >
            Continue Shopping
          </Button>
        </div>
      </div>
    </Modal>
  );
}
