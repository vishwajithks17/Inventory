import { useState, useEffect } from "react";
import { Login } from "./Login";
import { OTPVerification } from "./OTPVerification";
import { Register } from "./Register";
import { useAuth } from "../../context/AuthContext";
import { Logo } from "../Topbar/Logo";
import styles from "./Auth.module.scss";
import { authApi } from "../../lib/api-client";
import type { User } from "../../api";

type AuthStep = "login" | "otp" | "register" | "success";

const getApiErrorMessage = (err: unknown, fallback: string): string => {
  if (err && typeof err === "object" && "response" in err) {
    const response = (err as { response?: { data?: { errorMessage?: string } } }).response;
    return response?.data?.errorMessage ?? fallback;
  }
  return fallback;
};

const REGISTRATION_ENABLED = import.meta.env.VITE_ENABLE_REGISTRATION === "true";

export function AuthFlow() {
  const [step, setStep] = useState<AuthStep>("login");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [isRegistrationFlow, setIsRegistrationFlow] = useState(false);
  const [savedFormData, setSavedFormData] = useState<User | null>(null);
  const { login } = useAuth();

  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.slice(1);
      if (step !== "otp" && step !== "success") {
        if (REGISTRATION_ENABLED && hash === "register" && step !== "register") {
          setStep("register");
          setError("");
        } else if (hash === "login" && step !== "login") {
          setStep("login");
          setError("");
          setSavedFormData(null);
          setIsRegistrationFlow(false);
        }
      }
    };

    window.addEventListener("hashchange", handleHashChange);
    handleHashChange();

    return () => window.removeEventListener("hashchange", handleHashChange);
  }, [step]);

  const handleContinue = async (phone: string) => {
    try {
      setError("");
      setLoading(true);
      setIsRegistrationFlow(false);

      if((await authApi.sendOtp(phone)).status === 200) {
        setStep("otp");
        setPhoneNumber(phone);
      } else {
        throw new Error("Failed to send OTP");
      }
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, "Failed to send OTP"));
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (otp: string) => {
    try {
      setError("");
      setLoading(true);

      if (isRegistrationFlow) {
        if (!savedFormData) {
          throw new Error("Registration data not found");
        }
        savedFormData.otp = otp;
        if ((await authApi.register(savedFormData)).status === 200) {
          setSavedFormData(null);
          setStep("success");
        } else {
          throw new Error("Failed to register");
        }
      } else {
        const token = (await authApi.login(phoneNumber, otp)).data;
        login(token);
      }
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, "Invalid OTP. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (formData: User) => {
    try {
      setError("");
      setLoading(true);
      setIsRegistrationFlow(true);
      setSavedFormData(formData);

      const formatedPhoneNo = formData.phoneNo?.replace(/[^+\d]/g, "");

      if ((await authApi.sendOtp(formatedPhoneNo)).status === 200) {
        setPhoneNumber(formData.phoneNo);
        window.location.hash = "";
        setStep("otp");
      } else {
        throw new Error("Failed to send OTP");
      }
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, "Registration failed. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    const formatedPhoneNo = phoneNumber?.replace(/[^+\d]/g, "");
    try {
      if ((await authApi.sendOtp(formatedPhoneNo)).status !== 200) {
        throw new Error("Failed to send OTP");
      }
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, "Couldn't send otp again. Please try again after sometime"));
    }
  }

  const handleBack = () => {
    if (isRegistrationFlow) {
      setStep("register");
      window.location.hash = "register";
    } else {
      setStep("login");
      window.location.hash = "";
    }
    setError("");
  };

  const handleLoginRedirect = () => {
    setStep("login");
    setError("");
    setIsRegistrationFlow(false);
    setSavedFormData(null);
    window.location.hash = "";
  };

  const maskPhoneNumber = (phone: string) => {
    const cleaned = phone.replace(/\D/g, "");
    if (cleaned.length === 10) {
      return `(${cleaned.slice(0, 3)}) ***-${cleaned.slice(-3)}`;
    }
    return phone;
  };

  const renderStep = () => {
    if (step === "login") {
      return (
        <>
          <div className={styles.header}>
            <h2 className={styles.title}>Welcome Back</h2>
            <p className={styles.subtitle}>Sign in to shop</p>
          </div>
          <Login onContinue={handleContinue} loading={loading} />
        </>
      );
    }

    if (step === "register" && REGISTRATION_ENABLED) {
      return (
        <>
          <div className={styles.header}>
            <h2 className={styles.title}>Create Account</h2>
            <p className={styles.subtitle}>Join us to start shopping</p>
          </div>
          <Register onRegister={handleRegister} loading={loading} initialData={savedFormData} />
        </>
      );
    }

    if (step === "success" && REGISTRATION_ENABLED) {
      return (
        <>
          <div className={styles.header}>
            <h2 className={styles.title}>Account Created!</h2>
            <p className={styles.subtitle}>Your account has been successfully created</p>
          </div>
          <div className={styles.successContent}>
            <div className={styles.successIcon}>
              <svg width="64" height="64" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="#10b981" strokeWidth="2" />
                <path
                  d="M9 12l2 2 4-4"
                  stroke="#10b981"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <p className={styles.successMessage}>
              You can now sign in to your account and start shopping!
            </p>
            <button onClick={handleLoginRedirect} className={styles.primaryButton}>
              Go to Login
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path
                  d="M5 12h14M12 5l7 7-7 7"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>
        </>
      );
    }

    return (
      <>
        <div className={styles.header}>
          <h2 className={styles.title}>Verify Code</h2>
          <p className={styles.subtitle}>
            Enter the 6-digit code sent to {maskPhoneNumber(phoneNumber)}
          </p>
        </div>
        <OTPVerification
          onVerify={handleVerify}
          onBack={handleBack}
          onResendOtp={handleResendOtp}
          loading={loading}
          backButtonText={isRegistrationFlow ? "Back" : "Back to Phone Number"}
        />
      </>
    );
  };

  return (
    <div className={styles.authContainer}>
      <div className={styles.authCard}>
        <div className={styles.logoSection}>
          <Logo className={styles.logoIcon} />
          <h1 className={styles.brandName}>Invento</h1>
        </div>

        {renderStep()}

        {error && (
          <div className={styles.errorMessage}>{error}</div>
        )}

        <div className={styles.footer}>
          By signing in, you agree to our{" "}
          <a href="#terms">Terms of Service</a> and{" "}
          <a href="#privacy">Privacy Policy</a>
        </div>
      </div>
    </div>
  );
}
