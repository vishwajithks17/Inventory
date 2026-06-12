import { useState, type ChangeEvent, type FormEvent } from "react";
import { PhoneIcon } from "../../assets/icons";
import styles from "./Auth.module.scss";

const REGISTRATION_ENABLED = import.meta.env.VITE_ENABLE_REGISTRATION === "true";

interface LoginProps {
  onContinue: (phoneNumber: string) => void;
  loading?: boolean;
}

export const COUNTRY_CODES = [
  { code: "+91", country: "India", flag: "🇮🇳" },
  { code: "+1", country: "USA/Canada", flag: "🇺🇸" },
  { code: "+44", country: "UK", flag: "🇬🇧" },
  { code: "+61", country: "Australia", flag: "🇦🇺" },
  { code: "+971", country: "UAE", flag: "🇦🇪" },
  { code: "+65", country: "Singapore", flag: "🇸🇬" },
];

export function Login({ onContinue, loading = false }: Readonly<LoginProps>) {
  const [phoneNumber, setPhoneNumber] = useState("");
  const [countryCode, setCountryCode] = useState("+91");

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

  const handlePhoneChange = (e: ChangeEvent<HTMLInputElement>) => {
    const formatted = formatPhoneNumber(e.target.value);
    setPhoneNumber(formatted);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (phoneNumber.replace(/\D/g, "").length === 10) {
      // Combine country code with phone number
      const phoneWithCountryCode = countryCode + phoneNumber.replace(/\D/g, "");
      onContinue(phoneWithCountryCode);
    }
  };

  const isValid = phoneNumber.replace(/\D/g, "").length === 10;

  return (
    <form onSubmit={handleSubmit} className={`${styles.form} ${styles.loginForm}`}>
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
            value={phoneNumber}
            onChange={handlePhoneChange}
            placeholder="123-456-7890"
            className={styles.phoneInput}
            maxLength={12}
          />
        </div>
        <p className={styles.helperText}>We'll send you a 6-digit verification code</p>
      </div>

      <button
        type="submit"
        className={styles.primaryButton}
        disabled={!isValid || loading}
      >
        {loading ? (
          <>
            Sending...
            <div className={styles.spinner} />
          </>
        ) : (
          <>
            Continue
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

      {REGISTRATION_ENABLED && (
        <div className={styles.registerSection}>
          <span>New user? </span>
          <a href="#register" className={styles.registerLink}>Register here</a>
        </div>
      )}
    </form>
  );
}
