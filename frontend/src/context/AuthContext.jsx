import { createContext, useState, useEffect, useContext } from "react";
import axios from "../api/axiosClient";

const AuthContext = createContext(null);

const normalizeUserRole = (user) =>
  user?.role === "counsellor" ? { ...user, role: "counselor" } : user;

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const token = localStorage.getItem("token");
    const savedUser = localStorage.getItem("user");

    // Only use saved user if token exists
    if (token && savedUser) {
      try {
        return normalizeUserRole(JSON.parse(savedUser));
      } catch {
        return null;
      }
    }
    return null;
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      // No token - set user to null for landing page
      setUser(null);
      setLoading(false);
      return;
    }

    // Token exists - verify with backend
    axios
      .get("/auth/me")
      .then((res) => {
        const authenticatedUser = normalizeUserRole(res.data);
        setUser(authenticatedUser);
        localStorage.setItem("user", JSON.stringify(authenticatedUser));
      })
      .catch(() => {
        // Token invalid - clear everything
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = (token, userData) => {
    const authenticatedUser = normalizeUserRole(userData);
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(authenticatedUser));
    setUser(authenticatedUser);
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
