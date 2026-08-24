import { useRef, useState } from "react";
import { Button } from "antd";
import { adminApi } from "../../lib/api-client";
import styles from "./BulkCsvUpload.module.scss";
import { VALID_CATEGORIES } from "./constants";

const CSV_TEMPLATE = "name,price,quantity,category,base_unit\nExample Product,99.99,10,Tools,\nRope,5.00,100,Tools,METER\n";
const MAX_FILE_SIZE = 5 * 1024 * 1024;

type ParsedRow = {
  rowNum: number;
  name: string;
  price: string;
  quantity: string;
  category: string;
  baseUnit: string;
  errors: string[];
};

type ImportResult = { imported: number; skipped: number };

function validateRow(raw: string[], rowNum: number): ParsedRow {
  const [name = "", price = "", quantity = "", category = "", baseUnit = ""] = raw.map((s) => s.trim());
  const errors: string[] = [];
  if (!name) errors.push("Name required");
  if (!price || isNaN(Number(price)) || Number(price) < 0) errors.push("Invalid price");
  if (!quantity || isNaN(Number(quantity)) || Number(quantity) < 0) errors.push("Invalid quantity");
  if (!VALID_CATEGORIES.has(category)) errors.push("Invalid category");
  const VALID_UNITS = new Set(["", "METER", "LITER", "KG", "GRAM"]);
  if (!VALID_UNITS.has(baseUnit.toUpperCase())) errors.push("Invalid base_unit");
  return { rowNum, name, price, quantity, category, baseUnit: baseUnit.toUpperCase() || "", errors };
}

function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') { inQuotes = false; }
      else { field += ch; }
    } else {
      if (ch === '"') { inQuotes = true; }
      else if (ch === ',') { fields.push(field); field = ""; }
      else { field += ch; }
    }
  }
  fields.push(field);
  return fields;
}

function parseCsv(text: string): ParsedRow[] {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  if (lines.length === 0) return [];
  const startIdx = lines[0].toLowerCase().startsWith("name") ? 1 : 0;
  return lines.slice(startIdx).map((line, i) => validateRow(parseCsvLine(line), startIdx + i + 1));
}

function downloadTemplate() {
  const blob = new Blob([CSV_TEMPLATE], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "inventory_template.csv";
  a.click();
  URL.revokeObjectURL(url);
}

function quoteCsvField(value: string): string {
  if (value.includes(",") || value.includes('"') || value.includes("\n")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function buildValidFile(rows: ParsedRow[]): File {
  const header = "name,price,quantity,category,base_unit\n";
  const body = rows
    .filter((r) => r.errors.length === 0)
    .map((r) => [r.name, r.price, r.quantity, r.category, r.baseUnit].map(quoteCsvField).join(","))
    .join("\n");
  return new File([header + body], "import.csv", { type: "text/csv" });
}

interface BulkCsvUploadProps {
  onCancel: () => void;
  onDone: () => void;
}

export function BulkCsvUpload({ onCancel, onDone }: Readonly<BulkCsvUploadProps>) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [file, setFile] = useState<File | null>(null);
  const [rows, setRows] = useState<ParsedRow[]>([]);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [fileSizeError, setFileSizeError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const validRows = rows.filter((r) => r.errors.length === 0);
  const errorRows = rows.filter((r) => r.errors.length > 0);

  function handleFileChange(incoming: File | null) {
    if (!incoming) return;
    if (incoming.size > MAX_FILE_SIZE) {
      setFileSizeError("File exceeds the 5 MB limit. Please split it into smaller files.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    setFileSizeError(null);
    setFile(incoming);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    const dropped = e.dataTransfer.files[0];
    if (dropped?.name.endsWith(".csv")) handleFileChange(dropped);
  }

  async function handleNext() {
    if (!file) return;
    const text = await file.text();
    setRows(parseCsv(text));
    setStep(2);
  }

  async function handleImport() {
    setImporting(true);
    setApiError(null);
    try {
      const validFile = buildValidFile(rows);
      await adminApi.bulkAddToInventory(validFile);
      setResult({ imported: validRows.length, skipped: errorRows.length });
      setStep(3);
    } catch {
      setApiError("Upload failed. Please try again.");
    } finally {
      setImporting(false);
    }
  }

  function handleReset() {
    setStep(1);
    setFile(null);
    setRows([]);
    setResult(null);
    setApiError(null);
    setFileSizeError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  return (
    <>
      {/* Step tabs */}
      <div className={styles.tabs}>
        <div className={`${styles.tab} ${step === 1 ? styles.tabActive : styles.tabDone}`}>
          1 · Upload
        </div>
        <div className={`${styles.tab} ${step === 2 ? styles.tabActive : step > 2 ? styles.tabDone : ""}`}>
          2 · Preview
        </div>
        <div className={`${styles.tab} ${step === 3 ? styles.tabActive : ""}`}>
          3 · Result
        </div>
      </div>

      {/* Step 1: Upload */}
      {step === 1 && (
        <>
          <div className={styles.templateBanner}>
            <span className={styles.templateBannerText}>
              <strong>Need the format?</strong> Download the CSV template with the correct column headers.
            </span>
            <button className={styles.templateLink} onClick={downloadTemplate}>
              ⬇ Download template
            </button>
          </div>

          {file ? (
            <div className={styles.fileChip}>
              <span className={styles.fileIcon}>📄</span>
              <div>
                <div className={styles.fileName}>{file.name}</div>
                <div className={styles.fileMeta}>{(file.size / 1024).toFixed(1)} KB</div>
              </div>
              <button
                className={styles.fileRemove}
                onClick={() => {
                  setFile(null);
                  if (fileInputRef.current) fileInputRef.current.value = "";
                }}
              >
                ✕
              </button>
            </div>
          ) : (
            <div
              className={styles.dropZone}
              onDrop={handleDrop}
              onDragOver={(e) => e.preventDefault()}
              onClick={() => fileInputRef.current?.click()}
            >
              <div className={styles.dropIcon}>📂</div>
              <div className={styles.dropTitle}>Drag &amp; drop your CSV file here</div>
              <div className={styles.dropHint}>
                or <span className={styles.dropHintLink}>browse files</span>
                &nbsp;·&nbsp; .csv only &nbsp;·&nbsp; max 5 MB
              </div>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            style={{ display: "none" }}
            onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
          />
          {fileSizeError && (
            <p style={{ fontSize: 13, color: "#dc2626", margin: "4px 0 0" }}>{fileSizeError}</p>
          )}
        </>
      )}

      {/* Step 2: Preview */}
      {step === 2 && (
        <>
          <div className={styles.previewHeader}>
            <span className={styles.previewCount}>
              {rows.length} {rows.length === 1 ? "row" : "rows"} &nbsp;·&nbsp; {validRows.length} valid
              {errorRows.length > 0 && `, ${errorRows.length} with errors`}
            </span>
            {errorRows.length > 0 && (
              <span className={styles.previewErrors}>⚠ {errorRows.length} {errorRows.length === 1 ? "row" : "rows"} will be skipped — showing errors only</span>
            )}
          </div>
          {errorRows.length === 0 ? (
            <div className={styles.allValidBanner}>
              <span className={styles.allValidIcon}>✓</span>
              <span>All {rows.length} {rows.length === 1 ? "row is" : "rows are"} valid and ready to upload.</span>
            </div>
          ) : (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Name</th>
                    <th>Price (₹)</th>
                    <th>Qty</th>
                    <th>Category</th>
                    <th>Unit</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {errorRows.map((row) => (
                    <tr key={row.rowNum} className={styles.rowError}>
                      <td className={styles.rowNum}>{row.rowNum}</td>
                      <td className={row.errors.includes("Name required") ? styles.cellInvalid : undefined}>
                        {row.name || "—"}
                        {row.errors.includes("Name required") && (
                          <div className={styles.cellError}>Name required</div>
                        )}
                      </td>
                      <td className={row.errors.includes("Invalid price") ? styles.cellInvalid : undefined}>
                        {row.price || "—"}
                        {row.errors.includes("Invalid price") && (
                          <div className={styles.cellError}>Not a number</div>
                        )}
                      </td>
                      <td className={row.errors.includes("Invalid quantity") ? styles.cellInvalid : undefined}>
                        {row.quantity || "—"}
                        {row.errors.includes("Invalid quantity") && (
                          <div className={styles.cellError}>Not a number</div>
                        )}
                      </td>
                      <td className={row.errors.includes("Invalid category") ? styles.cellInvalid : undefined}>
                        {row.category || "—"}
                        {row.errors.includes("Invalid category") && (
                          <div className={styles.cellError}>Invalid category</div>
                        )}
                      </td>
                      <td>{row.baseUnit || "—"}</td>
                      <td>
                        <span className={styles.badgeErr}>✕ Error</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {apiError && <p style={{ fontSize: 13, color: "#dc2626", margin: "8px 0 0" }}>{apiError}</p>}
        </>
      )}

      {/* Step 3: Result */}
      {step === 3 && result && (
        <>
          <div className={styles.summary}>
            <div className={`${styles.summaryCard} ${styles.summaryCardSuccess}`}>
              <div className={styles.summaryNum}>{result.imported}</div>
              <div className={styles.summaryLabel}>Products imported</div>
            </div>
            {result.skipped > 0 && (
              <div className={`${styles.summaryCard} ${styles.summaryCardFailure}`}>
                <div className={styles.summaryNum}>{result.skipped}</div>
                <div className={styles.summaryLabel}>Rows skipped (errors)</div>
              </div>
            )}
          </div>
          {result.skipped > 0 && (
            <p className={styles.summaryNote}>
              The {result.skipped} skipped {result.skipped === 1 ? "row" : "rows"} had validation errors and were not imported. Fix them in your CSV and re-upload if needed.
            </p>
          )}
        </>
      )}

      {/* Footer */}
      <div className={styles.footer}>
        <div>
          {step === 1 && <span className={styles.footerHint}>Columns: name, price, quantity, category, base_unit (optional)</span>}
          {step === 2 && <Button onClick={() => { setStep(1); setApiError(null); }}>← Back</Button>}
        </div>
        <div className={styles.footerRight}>
          {step === 1 && (
            <>
              <Button onClick={onCancel}>Cancel</Button>
              <Button type="primary" disabled={!file} onClick={handleNext}>Next →</Button>
            </>
          )}
          {step === 2 && (
            <>
              <Button onClick={onCancel}>Cancel</Button>
              <Button
                type="primary"
                disabled={validRows.length === 0}
                loading={importing}
                onClick={handleImport}
              >
                Import {validRows.length} valid {validRows.length === 1 ? "row" : "rows"} →
              </Button>
            </>
          )}
          {step === 3 && (
            <>
              <Button onClick={handleReset}>Upload another file</Button>
              <Button type="primary" onClick={onDone}>Done</Button>
            </>
          )}
        </div>
      </div>
    </>
  );
}
