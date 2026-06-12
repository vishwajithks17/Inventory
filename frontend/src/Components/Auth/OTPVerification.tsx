import { useState, useRef, type KeyboardEvent, type FormEvent, useEffect } from "react";
import styles from "./Auth.module.scss";

const OTP_SLOT_IDS = ["otp-0", "otp-1", "otp-2", "otp-3", "otp-4", "otp-5"] as const;

interface OTPVerificationProps {
  onVerify: (otp: string) => void;
  onBack: () => void;
  onResendOtp: () => void;
  loading?: boolean;
  backButtonText?: string;
}

export function OTPVerification({ onVerify, onBack, onResendOtp, loading = false, backButtonText = "Back to Phone Number" }: Readonly<OTPVerificationProps>) {
  const [otp, setOtp] = useState<string[]>(["", "", "", "", "", ""]);
  const [resendTimer, setResendTimer] = useState(30);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  useEffect(() => {
    if (resendTimer > 0) {
      const timer = setTimeout(() => setResendTimer(resendTimer - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendTimer]);

  const handleChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;

    const newOtp = [...otp];
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);

    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData("text").replace(/\D/g, "");
    const newOtp = [...otp];

    for (let i = 0; i < Math.min(pastedData.length, 6); i++) {
      newOtp[i] = pastedData[i];
    }

    setOtp(newOtp);
    const nextEmptyIndex = newOtp.findIndex(val => !val);
    const focusIndex = nextEmptyIndex === -1 ? 5 : nextEmptyIndex;
    inputRefs.current[focusIndex]?.focus();
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const otpString = otp.join("");
    if (otpString.length === 6) {
      onVerify(otpString);
    }
  };

  const handleResend = () => {
    if (resendTimer === 0) {
      setResendTimer(30);
      setOtp(["", "", "", "", "", ""]);
      inputRefs.current[0]?.focus();
      onResendOtp();
    }
  };

  const isComplete = otp.every(digit => digit !== "");

  return (
    <form onSubmit={handleSubmit} className={styles.form}>
      <div className={styles.otpContainer} onPaste={handlePaste}>
        {OTP_SLOT_IDS.map((id, index) => (
          <input
            key={id}
            ref={(el) => { inputRefs.current[index] = el; }}
            type="text"
            inputMode="numeric"
            maxLength={1}
            value={otp[index]}
            onChange={(e) => handleChange(index, e.target.value)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            className={styles.otpInput}
          />
        ))}
      </div>

      <div className={styles.resendSection}>
        <span>Didn't receive the code? </span>
        <button
          type="button"
          onClick={handleResend}
          className={styles.resendButton}
          disabled={resendTimer > 0}
        >
          {resendTimer > 0 ? `Resend in ${resendTimer}s` : "Resend"}
        </button>
      </div>

      <button
        type="submit"
        className={styles.primaryButton}
        disabled={!isComplete || loading}
      >
        {loading ? (
          <>
            Verifying...
            <div className={styles.spinner} />
          </>
        ) : (
          <>
            Verify Code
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

      <button type="button" onClick={onBack} className={styles.backButton}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
          <path
            d="M19 12H5M12 19l-7-7 7-7"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        {backButtonText}
      </button>
    </form>
  );
}
