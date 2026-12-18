import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { jwtDecode } from "jwt-decode";
import axios from "axios";
import { encryptValue } from "@/utils/crypto";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem("accessToken"));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      if (token) {
        try {
          const decoded = jwtDecode(token);
          if (decoded.exp * 1000 < Date.now()) {
            await refreshAccessToken();
          } else {
            setUser(decoded);
          }
        } catch {
          clearAuth();
        }
      }
      setLoading(false);
    };
    init();
  }, []);

  const clearAuth = () => {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    setToken(null);
    setUser(null);
  };

  const refreshAccessToken = useCallback(async () => {
    const storedRefreshToken = localStorage.getItem("refreshToken");
    if (!storedRefreshToken) throw new Error("No refresh token.");
    const response = await axios.post(`${API_BASE_URL}/auth/refresh`, { token: storedRefreshToken });
    const { accessToken, refreshToken } = response.data.data;
    localStorage.setItem("accessToken", accessToken);
    localStorage.setItem("refreshToken", refreshToken);
    setToken(accessToken);
    setUser(jwtDecode(accessToken));
    return accessToken;
  }, [])

  const login = async (email, password) => {
    try {
      const encryptedPassword = encryptValue(password);
      const response = await axios.post(`${API_BASE_URL}/auth/login`, {
        email,
        password: encryptedPassword,
      });

      const { success, message, data } = response.data;
      if (!success) throw new Error(message || "Login failed.");

      const { accessToken, refreshToken } = data;
      localStorage.setItem("accessToken", accessToken);
      localStorage.setItem("refreshToken", refreshToken);
      setToken(accessToken);
      setUser(jwtDecode(accessToken));
      return response.data;
    } catch (err) {
      const resData = err.response?.data;
      const message =
        resData?.error?.message ||
        resData?.message ||
        (err.code === "ERR_NETWORK"
          ? `Cannot reach server at ${API_BASE_URL}. Check your .env and backend.`
          : err.message);
      throw new Error(message);
    }
  };

  const logout = useCallback(async () => {
    try {
      const accessToken = localStorage.getItem("accessToken");
      if (accessToken) {
        await axios.post(
          `${API_BASE_URL}/auth/logout`,
          {},
          { headers: { Authorization: `Bearer ${accessToken}` } }
        );
      }
    } catch {
      // proceed with local clear even if API call fails
    } finally {
      clearAuth();
    }
  }, []);

  const isAuthenticated = !!token && !!user;

  return (
    <AuthContext.Provider value={{ user, token, login, logout, refreshAccessToken, isAuthenticated, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
