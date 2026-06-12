import { useEffect, useRef, useState } from "react";
import { Button, Input, InputNumber, Select } from "antd";
import { Modal } from "../Common";
import styles from "./EditProductModal.module.scss";
import type { Item } from "../../api";
import { adminApi } from "../../lib/api-client";
import { uploadWithPresignedUrl } from "../../lib/BlobUtil";
import { CATEGORY_OPTIONS } from "./constants";

interface EditProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: Item | null;
  onSaveSuccess: () => void;
}

type EditFormState = {
  name: string;
  quantity: number;
  price: number;
  category: string | undefined;
  imageFile: File | null;
};

type FormErrors = {
  name?: string;
  quantity?: string;
  price?: string;
  category?: string;
};

type ResponseState = { type: "success" | "error"; message: string } | null;

function validate(fields: EditFormState): FormErrors {
  const errs: FormErrors = {};
  if (!fields.name.trim()) errs.name = "Product name is required";
  else if (fields.name.length > 255) errs.name = "Product name cannot exceed 255 characters";
  if (!fields.quantity) errs.quantity = "Quantity is required";
  if (!fields.price) errs.price = "Price is required";
  if (!fields.category) errs.category = "Category is required";
  return errs;
}

export function EditProductModal({ isOpen, onClose, product, onSaveSuccess }: Readonly<EditProductModalProps>) {
  const [fields, setFields] = useState<EditFormState>({
    name: "",
    quantity: 0,
    price: 0,
    category: undefined,
    imageFile: null,
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [response, setResponse] = useState<ResponseState>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (product) {
      setFields({
        name: product.name,
        quantity: product.quantity,
        price: product.price,
        category: product.category,
        imageFile: null,
      });
      setErrors({});
      setResponse(null);
    }
  }, [product]);

  const updateField = (field: keyof FormErrors, updater: (prev: EditFormState) => EditFormState) => {
    setResponse(null);
    setErrors((prev) => ({ ...prev, [field]: undefined }));
    setFields(updater);
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setResponse(null);
    const file = e.target.files?.[0] ?? null;
    setFields((prev) => ({ ...prev, imageFile: file }));
  };

  const resetForm = () => {
    setErrors({});
    setResponse(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSave = async () => {
    const errs = validate(fields);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    try {
      const updatedItem: Item = {
        ...product,
        name: fields.name,
        quantity: fields.quantity,
        price: fields.price,
        category: fields.category,
        imageUploaded: fields.imageFile != null,
      };
      const res = await adminApi.updateInventory(product!.id!, updatedItem);
      setResponse({ type: "success", message: "Product update successful" });
      onSaveSuccess();
      if (res.status === 200) {
        if (fields.imageFile && res.data?.preSignedUrl) {
          await uploadWithPresignedUrl(fields.imageFile, res.data.preSignedUrl, fields.imageFile.type);
        }
        setTimeout(handleClose, 3000);
      }
    } catch {
      setResponse({ type: "error", message: "Failed to update product" });
    }
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };


  const footer = (
    <div className={styles.customFooter}>
      {response && (
        <p className={`${response.type === "success" ? styles.successMsg : styles.errorMsg} ${styles.footerMsg}`}>
          {response.message}
        </p>
      )}
      <div className={styles.footerBtns}>
        <Button onClick={handleClose}>Cancel</Button>
        <Button type="primary" onClick={handleSave}>Save</Button>
      </div>
    </div>
  );

  return (
    <Modal
      title="Edit Product"
      subtitle="Edit product details"
      isOpen={isOpen}
      onClose={handleClose}
      closable={false}
      footer={footer}
    >
      <div className={styles.form}>
        <div className={styles.field}>
          <label className={styles.label}>Name
            <Input
              placeholder="Enter product name"
              value={fields.name}
              status={errors.name ? "error" : ""}
              onChange={(e) => updateField("name", (prev) => ({ ...prev, name: e.target.value }))}
            />
          </label>
          {errors.name && <span className={styles.fieldError}>{errors.name}</span>}
        </div>

        <div className={styles.field}>
          <label className={styles.label}>Quantity
            <InputNumber
              min={0}
              placeholder="Enter quantity"
              value={fields.quantity || null}
              status={errors.quantity ? "error" : ""}
              onChange={(val) => updateField("quantity", (prev) => ({ ...prev, quantity: val ?? 0 }))}
              className={styles.fullWidth}
            />
          </label>
          {errors.quantity && <span className={styles.fieldError}>{errors.quantity}</span>}
        </div>

        <div className={styles.field}>
          <label className={styles.label}>Price (₹)
            <InputNumber
              min={0}
              precision={2}
              placeholder="Enter price"
              value={fields.price || null}
              status={errors.price ? "error" : ""}
              onChange={(val) => updateField("price", (prev) => ({ ...prev, price: val ?? 0 }))}
              className={styles.fullWidth}
            />
          </label>
          {errors.price && <span className={styles.fieldError}>{errors.price}</span>}
        </div>

        <div className={styles.field}>
          <label className={styles.label}>Category
            <Select
              placeholder="Select category"
              value={fields.category}
              status={errors.category ? "error" : ""}
              onChange={(val) => updateField("category", (prev) => ({ ...prev, category: val }))}
              className={styles.fullWidth}
              options={CATEGORY_OPTIONS}
            />
          </label>
          {errors.category && <span className={styles.fieldError}>{errors.category}</span>}
        </div>

        <div className={styles.field}>
          <label className={styles.label}>Picture
            <div className={styles.pictureRow}>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className={styles.fileInput}
              />
              {response && (
                <p className={`${response.type === "success" ? styles.successMsg : styles.errorMsg} ${styles.desktopMsg}`}>
                  {response.message}
                </p>
              )}
            </div>
          </label>
        </div>
      </div>
    </Modal>
  );
}
