import { createContext, useContext, useEffect, useState } from "react";
import api from "../services/api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    let active = true;

    api
      .get("/auth/me")
      .then(({ data }) => {
        if (active) setUser(data.user);
      })
      .catch((error) => {
        if (!active || error.response?.status === 401) return;
        setAuthError(
          error.response?.data?.message || "Unable to verify your session.",
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function login(credentials) {
    const { data } = await api.post("/auth/login", credentials);
    setAuthError("");
    setUser(data.user);
    return data.user;
  }

  async function register(details) {
    const { data } = await api.post("/auth/register", details);
    setAuthError("");
    setUser(data.user);
    return data.user;
  }

  async function logout() {
    await api.post("/auth/logout");
    setUser(null);
    setAuthError("");
  }

  async function updateProfile(details) {
    const { data } = await api.patch("/users/me", details);
    setUser(data.user);
    return data.user;
  }

  async function uploadProfilePhoto(file) {
    const formData = new FormData();
    formData.append("photo", file);
    const { data } = await api.post("/users/me/photo", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    setUser(data.user);
    return data.user;
  }

  const value = {
    user,
    isLoading,
    authError,
    login,
    register,
    logout,
    updateProfile,
    uploadProfilePhoto,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }
  return context;
}
