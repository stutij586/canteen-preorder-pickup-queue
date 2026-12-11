import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getStoredToken, setStoredToken } from "../services/api";
import {
  fetchCurrentUser,
  loginAccount,
  registerStudent,
} from "../services/authService";
import { connectSocket, disconnectSocket } from "../services/socket";
import { fetchKitchenOrders, fetchMyOrders } from "../services/orderService";

const AuthContext = createContext(null);

function connectAuthenticatedSocket(accessToken, currentUser) {
  const options = {
    onPollingError: (error) => {
      window.dispatchEvent(new CustomEvent("canteen:socket-error", { detail: error }));
    },
  };
  if (currentUser.role === "staff") {
    options.fetchKitchenOrders = fetchKitchenOrders;
    options.onKitchenOrders = (data) => {
      window.dispatchEvent(new CustomEvent("canteen:kitchen-orders", { detail: data }));
    };
  } else {
    options.fetchStudentOrders = fetchMyOrders;
    options.onStudentOrders = (orders) => {
      window.dispatchEvent(new CustomEvent("canteen:student-orders", { detail: orders }));
    };
  }
  connectSocket(accessToken, options);
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => getStoredToken());
  const [loading, setLoading] = useState(Boolean(getStoredToken()));

  const hydrateUser = useCallback(async () => {
    const existingToken = getStoredToken();
    if (!existingToken) {
      setLoading(false);
      return;
    }

    try {
      const response = await fetchCurrentUser();
      setUser(response.user);
      setToken(existingToken);
      connectAuthenticatedSocket(existingToken, response.user);
    } catch {
      setStoredToken(null);
      setToken(null);
      setUser(null);
      disconnectSocket();
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    hydrateUser();
    return () => disconnectSocket();
  }, [hydrateUser]);

  const login = useCallback(async (credentials) => {
    const response = await loginAccount(credentials);
    setStoredToken(response.access_token);
    setToken(response.access_token);
    setUser(response.user);
    connectAuthenticatedSocket(response.access_token, response.user);
    return response.user;
  }, []);

  const register = useCallback(async (details) => {
    const response = await registerStudent(details);
    setStoredToken(response.access_token);
    setToken(response.access_token);
    setUser(response.user);
    connectAuthenticatedSocket(response.access_token, response.user);
    return response.user;
  }, []);

  const logout = useCallback(() => {
    setStoredToken(null);
    setToken(null);
    setUser(null);
    disconnectSocket();
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      isAuthenticated: Boolean(user && token),
      login,
      register,
      logout,
      refreshUser: hydrateUser,
    }),
    [user, token, loading, login, register, logout, hydrateUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside an AuthProvider");
  }
  return context;
}
