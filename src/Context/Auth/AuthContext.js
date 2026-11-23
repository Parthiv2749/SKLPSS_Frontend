import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import axios from "axios";

const AuthContext = createContext();
// import { useNavigate } from "react-router-dom";

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(localStorage.getItem("token") || null);
  const [, setRefreshToken] = useState(localStorage.getItem("refreshToken") || null);
  const [permissions, setPermissions] = useState(() => {
    const stored = localStorage.getItem("permissions");
    return stored ? JSON.parse(stored) : [];
  });
  // const navigate = useNavigate();
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem("user");
    return stored ? JSON.parse(stored) : null;
  });

  const [isInitializing, setIsInitializing] = useState(!!localStorage.getItem("token"));

  const login = (accessToken, refresh, userPermissions = [], userInfo = null) => {
    localStorage.setItem("token", accessToken);
    localStorage.setItem("refreshToken", refresh);
    localStorage.setItem("permissions", JSON.stringify(userPermissions));
    if (userInfo) {
      localStorage.setItem("user", JSON.stringify(userInfo));
    }

    setToken(accessToken);
    setRefreshToken(refresh);
    setPermissions(userPermissions);
    setUser(userInfo);
    // console.log("✅ Login successful");
  };

  const logout = () => {
    // console.log("🚪 Logging out...");
    localStorage.removeItem("token");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("permissions");
    localStorage.removeItem("user");

    setToken(null);
    setRefreshToken(null);
    setPermissions([]);
    setUser(null);
    // navigate("/login", { replace: true });
  };

  // Asks the server whether the stored session is still valid. Returns the new access token or null.
  // Permissions are re-read from the server so a tampered localStorage value is overwritten.
  const refreshAccessToken = useCallback(async () => {
    const storedRefresh = localStorage.getItem("refreshToken");
    if (!storedRefresh) {
      logout();
      return null;
    }

    try {
      const response = await axios.post(
        `${process.env.REACT_APP_NETWORK}/refresh`,
        storedRefresh,
        { headers: { "Content-Type": "application/json" } }
      );

      const newAccessToken = response.data.access_token;
      localStorage.setItem("token", newAccessToken);
      setToken(newAccessToken);
      if (Array.isArray(response.data.permissions)) {
        localStorage.setItem("permissions", JSON.stringify(response.data.permissions));
        setPermissions(response.data.permissions);
      }
      return newAccessToken;
    } catch (err) {
      console.error("Error refreshing token:", err.response?.data || err.message);
      logout();
      return null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Validate any stored session once on page load. Until this finishes, isInitializing stays true
  // so nothing protected is rendered and the login page does not auto-redirect on a stale token.
  const hasValidated = useRef(false);

  useEffect(() => {
    if (hasValidated.current) return;
    hasValidated.current = true;
    const validate = async () => {
      if (localStorage.getItem("token")) {
        await refreshAccessToken();
      }
      setIsInitializing(false);
    };
    validate();
  }, [refreshAccessToken]);

  return (
    <AuthContext.Provider value={{ token, refreshAccessToken, login, logout, permissions, user, isInitializing }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
