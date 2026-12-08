// AuthContext.tsx
import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { useToast } from "@chakra-ui/react";
import axios from "axios";
import api from "../services/api";
import { useNavigate } from "react-router-dom"; // Import useNavigate

interface User {
  id: number;
  username: string;
  role: string;
  token: string;
  driverId?: number;
}

interface AuthContextType {
  user: User | null;
  loading: boolean; 
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
  register: (
    username: string,
    password: string,
    address: string,
    phone: string,
    nic: string
  ) => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const toast = useToast();
  const navigate = useNavigate(); // Initialize useNavigate at the top level
  const [loading, setLoading] = useState(true);

  const clearSession = useCallback(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
  }, []);

  const restore = useCallback(async (token: string) => {
    const { data } = await api.get("/user/check-session", { headers: { Authorization: `Bearer ${token}` } });
    return { ...data, id: data.customerId, token } as User;
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("token");
    let active = true;
    const expire = () => {
      clearSession();
      if (!toast.isActive("expired-session")) toast({ id: "expired-session", title: "Session expired. Please sign in again.", status: "warning" });
    };
    window.addEventListener("cab-session-expired", expire);
    if (token) {
      restore(token).then(account => {
        if (active) setUser(account);
      }).catch(error => {
        if (!active) return;
        if (axios.isAxiosError(error) && error.response?.status === 401) clearSession();
        else toast({ title: "Could not restore your session. Refresh when the backend is reachable.", status: "warning" });

      }).finally(() => {
        if (active) setLoading(false);
      });
    } else setLoading(false);
    return () => {
      active = false;
      window.removeEventListener("cab-session-expired", expire);
    };
  }, [clearSession, restore, toast]);

  const signIn = async (path: string, fields: Record<string, string>) => {
    const { data } = await api.post(path, fields);
    const account = path === "/user/add-user"
      ? { id: Number(data.id), role: data.role, username: data.username, token: data.token }
      : await restore(data.token);
    localStorage.setItem("token", data.token);
    setUser(account);
    navigate(account.role === "ADMIN" ? "/admin" : account.role === "DRIVER" ? "/driver" : "/");
  };

  const login = (username: string, password: string) => signIn("/user/login", { username, password });
  const register = (username: string, password: string, address: string, phone: string, nic: string) =>
    signIn("/user/add-user", { username, password, address, phone, nic });
  const logout = () => { clearSession(); navigate("/"); };

  return <AuthContext.Provider value={{ user, login, logout, register, loading }}>
    {!loading && children}
  </AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("Missing AuthProvider");
  return context;
};
