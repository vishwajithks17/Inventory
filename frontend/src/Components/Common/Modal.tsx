import { Modal as AntModal } from "antd";
import { type ReactNode } from "react";
import styles from "./Modal.module.scss";

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  onOk?: () => void;
  okText?: string;
  cancelText?: string;
  closable?: boolean;
  headerRight?: ReactNode;
  width?: number;
}

export function Modal({ isOpen, onClose, title, subtitle, children, footer, onOk, okText = "OK", cancelText = "Cancel", closable = true, headerRight, width }: Readonly<ModalProps>) {
  const isOkCheck = (onOk ? undefined : null);
  const resolvedFooter = footer !== undefined ? footer : isOkCheck;

  return (
    <AntModal
      open={isOpen}
      onCancel={onClose}
      onOk={onOk}
      width={width}
      okText={okText}
      cancelText={cancelText}
      transitionName=""
      maskTransitionName=""
      closable={closable}
      title={
        <div className={styles.titleBlock}>
          <div className={styles.titleGroup}>
            <span className={styles.title}>{title}</span>
            {subtitle && <span className={styles.subtitle}>{subtitle}</span>}
          </div>
          {headerRight && <div className={styles.headerRight}>{headerRight}</div>}
        </div>
      }
      footer={resolvedFooter}
      destroyOnHidden
    >
      {children}
    </AntModal>
  );
}
