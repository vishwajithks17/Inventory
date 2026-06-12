import { useState, useEffect, type ChangeEvent, type FormEvent } from "react";
import { PhoneIcon } from "../../assets/icons";
import styles from "./Auth.module.scss";
import type { User } from "../../api";
import { COUNTRY_CODES } from "./Login";

interface RegisterProps {
  onRegister: (formData: User) => void;
  loading?: boolean;
  initialData?: User | null;
}

const defaultFormData: User = {
  name: "",
  addressLine1: "",
  addressLine2: "",
  city: "",
  state: "",
  zipCode: "",
  phoneNo: "",
};

const INDIAN_STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
];

// Helper function to parse phone number with country code
const parsePhoneNumber = (phoneWithCode: string) => {
  if (!phoneWithCode || !phoneWithCode.startsWith("+")) {
    return { countryCode: "+91", phoneNumber: phoneWithCode || "" };
  }

  // Try to match against known country codes
  for (const country of COUNTRY_CODES) {
    if (phoneWithCode.startsWith(country.code)) {
      const phoneNumber = phoneWithCode.substring(country.code.length);
      return { countryCode: country.code, phoneNumber };
    }
  }

  // Default fallback
  return { countryCode: "+91", phoneNumber: phoneWithCode };
};

export function Register({ onRegister, loading = false, initialData = null }: Readonly<RegisterProps>) {
  const [formData, setFormData] = useState<User>(defaultFormData);
  const [countryCode, setCountryCode] = useState("+91");

  // Helper function to format phone number
  const formatPhoneNumber = (value: string) => {
    const cleaned = value.replace(/\D/g, "");
    const match = RegExp(/^(\d{0,3})(\d{0,3})(\d{0,4})$/).exec(cleaned);
    if (match) {
      const formatted = [match[1], match[2], match[3]]
        .filter(Boolean)
        .join("-");
      return formatted;
    }
    return value;
  };

  // Parse initialData to separate country code and phone number
  useEffect(() => {
    if (initialData) {
      const { countryCode: extractedCode, phoneNumber } = parsePhoneNumber(initialData.phoneNo || "");
      setCountryCode(extractedCode);
      setFormData({
        ...initialData,
        phoneNo: formatPhoneNumber(phoneNumber),
      });
    }
  }, [initialData]);

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;

    if (name === "phoneNo") {
      setFormData((prev) => ({ ...prev, [name]: formatPhoneNumber(value) }));
    } else if (name === "zipCode") {
      const cleaned = value.replace(/\D/g, "");
      setFormData((prev) => ({ ...prev, [name]: cleaned.slice(0, 6) }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isValid) {
      // Combine country code with phone number
      const phoneWithCountryCode = countryCode + formData.phoneNo.replace(/\D/g, "");
      onRegister({ ...formData, phoneNo: phoneWithCountryCode });
    }
  };

  const isValid =
    formData.name.trim() !== "" &&
    formData.addressLine1.trim() !== "" &&
    formData.city.trim() !== "" &&
    formData.state !== "" &&
    formData.zipCode.length === 6 &&
    formData.phoneNo.replace(/\D/g, "").length === 10;

  return (
    <form onSubmit={handleSubmit} className={styles.form}>
      <div className={styles.inputGroup}>
        <label className={styles.label}>Full Name</label>
        <input
          type="text"
          name="name"
          value={formData.name}
          onChange={handleChange}
          placeholder="John Doe"
          className={styles.input}
          required
        />
      </div>

      <div className={styles.inputGroup}>
        <label className={styles.label}>
          <PhoneIcon width={18} height={18} color="#6366f1" />
          Phone Number
        </label>
        <div className={styles.phoneInputWrapper}>
          <select
            value={countryCode}
            onChange={(e) => setCountryCode(e.target.value)}
            className={styles.countryCodeSelect}
          >
            {COUNTRY_CODES.map((country) => (
              <option key={country.code} value={country.code}>
                {country.flag} {country.code}
              </option>
            ))}
          </select>
          <input
            type="tel"
            name="phoneNo"
            value={formData.phoneNo}
            onChange={handleChange}
            placeholder="123-456-7890"
            className={styles.phoneInput}
            maxLength={12}
            required
          />
        </div>
      </div>

      <div className={styles.inputGroup}>
        <label className={styles.label}>Address Line 1</label>
        <input
          type="text"
          name="addressLine1"
          value={formData.addressLine1}
          onChange={handleChange}
          placeholder="Street address, P.O. box"
          className={styles.input}
          required
        />
      </div>

      <div className={styles.inputGroup}>
        <label className={styles.label}>
          Address Line 2 <span className={styles.optional}>(Optional)</span>
        </label>
        <input
          type="text"
          name="addressLine2"
          value={formData.addressLine2}
          onChange={handleChange}
          placeholder="Apartment, suite, unit, building, floor, etc."
          className={styles.input}
        />
      </div>

      <div className={styles.formRow}>
        <div className={styles.inputGroup}>
          <label className={styles.label}>City</label>
          <input
            type="text"
            name="city"
            value={formData.city}
            onChange={handleChange}
            placeholder="Bangalore"
            className={styles.input}
            required
          />
        </div>

        <div className={styles.inputGroup}>
          <label className={styles.label}>ZIP Code</label>
          <input
            type="text"
            name="zipCode"
            value={formData.zipCode}
            onChange={handleChange}
            placeholder="560001"
            className={styles.input}
            maxLength={6}
            required
          />
        </div>
      </div>

      <div className={styles.inputGroup}>
        <label className={styles.label}>State</label>
        <select
          name="state"
          value={formData.state}
          onChange={handleChange}
          className={styles.select}
          required
        >
          <option value="">Select State</option>
          {INDIAN_STATES.map((state) => (
            <option key={state} value={state}>
              {state}
            </option>
          ))}
        </select>
      </div>

      <button
        type="submit"
        className={styles.primaryButton}
        disabled={!isValid || loading}
      >
        {loading ? (
          <>
            Registering...
            <div className={styles.spinner} />
          </>
        ) : (
          <>
            Register
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path
                d="M5 12h14M12 5l7 7-7 7"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </>
        )}
      </button>

      <div className={styles.registerSection}>
        <span>Already have an account? </span>
        <a href="#login" className={styles.registerLink}>
          Sign in here
        </a>
      </div>
    </form>
  );
}
