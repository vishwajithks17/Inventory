import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import globalAxios from "axios";
import { setAuthToken, clearAuthToken } from "../lib/api-client";

export interface User {
  id: string;
  username: string;
  role: string;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (token: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: Readonly<AuthProviderProps>) {
  const [user, setUser] = useState<User | null>(() => {
    const token = localStorage.getItem("authToken");
    if (!token) return null;
    try {
      const decoded = parseJwt(token);
      setAuthToken(token);
      return {
        id: decoded.sub || decoded.userId || "",
        username: decoded.username || decoded.sub || "",
        role: decoded.role || "user",
      };
    } catch (error) {
      console.error("Invalid token:", error);
      localStorage.removeItem("authToken");
      return null;
    }
  });

  const login = useCallback((token: string) => {
    try {
      const decoded = parseJwt(token);
      const userData: User = {
        id: decoded.sub || decoded.userId || "",
        username: decoded.username || decoded.sub || "",
        role: decoded.role || "user"
      };

      localStorage.setItem("authToken", token);
      setAuthToken(token);
      setUser(userData);
    } catch (error) {
      console.error("Failed to parse token:", error);
      throw new Error("Invalid token");
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("authToken");
    clearAuthToken();
    setUser(null);
  }, []);

  useEffect(() => {
    const interceptorId = globalAxios.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          const errorCode = error.response?.data?.errorCode;
          if (errorCode === "TOKEN_EXPIRED" || errorCode === "INVALID_TOKEN") {
            logout();
          }
        }
        return Promise.reject(error as Error);
      }
    );
    return () => globalAxios.interceptors.response.eject(interceptorId);
  }, [logout]);

  const isAdmin = user?.role?.toLowerCase() === "admin";

  const contextValue = useMemo(() => ({
    user,
    isAuthenticated: Boolean(user),
    isAdmin,
    login,
    logout,
  }), [user, isAdmin, login, logout]);

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

interface JwtPayload {
  sub?: string;
  userId?: string;
  username?: string;
  role?: string;
}

function parseJwt(token: string): JwtPayload {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload) as JwtPayload;
}
