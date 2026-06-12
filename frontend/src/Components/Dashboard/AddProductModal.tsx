import { useRef, useState } from "react";
import { Button, Input, InputNumber, Select } from "antd";
import { Modal } from "../Common";
import { BulkCsvUpload } from "./BulkCsvUpload";
import styles from "./AddProductModal.module.scss";
import type { Item } from "../../api";
import { adminApi } from "../../lib/api-client";
import { uploadWithPresignedUrl } from "../../lib/BlobUtil";
import { CATEGORY_OPTIONS } from "./constants";

interface AddProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

type ProductFormState = Item & {
  imageFile: File | null;
};

type FormErrors = {
  name?: string;
  quantity?: string;
  price?: string;
  category?: string;
};

type ResponseState = { type: "success" | "error"; message: string } | null;

type Mode = "single" | "bulk";

const INITIAL_STATE: ProductFormState = {
  name: "",
  quantity: 0,
  price: 0,
  category: undefined,
  imageFile: null,
};

function validate(fields: ProductFormState): FormErrors {
  const errs: FormErrors = {};
  if (!fields.name.trim()) errs.name = "Product name is required";
  else if (fields.name.length > 255) errs.name = "Product name cannot exceed 255 characters";
  if (!fields.quantity) errs.quantity = "Quantity is required";
  if (!fields.price) errs.price = "Price is required";
  if (!fields.category) errs.category = "Category is required";
  return errs;
}

export function AddProductModal({ isOpen, onClose, onSuccess }: Readonly<AddProductModalProps>) {
  const [mode, setMode] = useState<Mode>("single");
  const [fields, setFields] = useState<ProductFormState>(INITIAL_STATE);
  const [errors, setErrors] = useState<FormErrors>({});
  const [response, setResponse] = useState<ResponseState>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const updateField = (field: keyof FormErrors, updater: (prev: ProductFormState) => ProductFormState) => {
    setResponse(null);
    setErrors((prev) => ({ ...prev, [field]: undefined }));
    setFields(updater);
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setResponse(null);
    const file = e.target.files?.[0] ?? null;
    setFields((prev) => ({ ...prev, imageFile: file, imageUploaded: file != null }));
  };

  const resetForm = () => {
    setFields(INITIAL_STATE);
    setErrors({});
    setResponse(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleAdd = async () => {
    const errs = validate(fields);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    try {
      const res = await adminApi.addToInventory(fields);
      setResponse({ type: "success", message: res.data?.message });
      if (res.status === 201) {
        if (fields.imageFile && res.data?.preSignedUrl) {
          await uploadWithPresignedUrl(fields.imageFile, res.data.preSignedUrl, fields.imageFile.type);
        }
        setTimeout(resetForm, 3000);
        onSuccess?.();
      }
    } catch {
      setResponse({ type: "error", message: "Failed to add product" });
    }
  };


  const handleClose = () => {
    resetForm();
    setMode("single");
    onClose();
  };

  const singleFooter = (
    <div className={styles.customFooter}>
      {response && (
        <p className={`${response.type === "success" ? styles.successMsg : styles.errorMsg} ${styles.footerMsg}`}>
          {response.message}
        </p>
      )}
      <div className={styles.footerBtns}>
        <Button onClick={handleClose}>Cancel</Button>
        <Button type="primary" onClick={handleAdd}>Add</Button>
      </div>
    </div>
  );

  const modeSwitcher = (
    <div className={styles.modeSwitcher}>
      <button
        className={`${styles.modeBtn} ${mode === "single" ? styles.modeBtnActive : ""}`}
        onClick={() => setMode("single")}
      >
        Single
      </button>
      <button
        className={`${styles.modeBtn} ${mode === "bulk" ? styles.modeBtnActive : ""}`}
        onClick={() => setMode("bulk")}
      >
        Bulk CSV
      </button>
    </div>
  );

  return (
    <Modal
      title="Add Product"
      subtitle={mode === "single" ? "Add a product to the inventory" : "Upload a CSV to add multiple products at once"}
      isOpen={isOpen}
      onClose={handleClose}
      closable={false}
      headerRight={modeSwitcher}
      footer={mode === "bulk" ? null : singleFooter}
    >
      {mode === "single" && (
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
      )}

      {mode === "bulk" && (
        <BulkCsvUpload onCancel={handleClose} onDone={handleClose} />
      )}
    </Modal>
  );
}
