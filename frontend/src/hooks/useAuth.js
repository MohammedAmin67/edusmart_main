import { useState } from "react";
import API from "../api/axios.js";
import { userData as mockUserData } from "../data/mockData.js";

function mergeUserWithMock(user) {
  if (!user) return null;
  return {
    ...mockUserData,
    ...user,
    stats: { ...mockUserData.stats, ...(user.stats || {}) },
  };
}

const TOKEN_KEY = "token"; // ✅ must match axios.js
const USER_KEY = "user";

export const useAuth = () => {
  const [user, setUser] = useState(() => {
    const saved =
      sessionStorage.getItem(USER_KEY) || localStorage.getItem(USER_KEY);
    return mergeUserWithMock(saved ? JSON.parse(saved) : null);
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const persist = (rememberMe) => (rememberMe ? localStorage : sessionStorage);

  const signup = async (form) => {
    setLoading(true);
    setError("");
    try {
      const { data } = await API.post("/auth/signup", form);

      const storage = persist(Boolean(form?.rememberMe));
      storage.setItem(TOKEN_KEY, data.token);
      storage.setItem(USER_KEY, JSON.stringify(mergeUserWithMock(data.user)));

      // clear the other storage to avoid conflicts
      (storage === localStorage ? sessionStorage : localStorage).removeItem(
        TOKEN_KEY,
      );
      (storage === localStorage ? sessionStorage : localStorage).removeItem(
        USER_KEY,
      );

      setUser(mergeUserWithMock(data.user));
    } catch (err) {
      setError(err.response?.data?.msg || "Signup failed");
    } finally {
      setLoading(false);
    }
  };

  const login = async (form) => {
    setLoading(true);
    setError("");
    try {
      const { data } = await API.post("/auth/login", form);

      const storage = persist(Boolean(form?.rememberMe));
      storage.setItem(TOKEN_KEY, data.token);
      storage.setItem(USER_KEY, JSON.stringify(mergeUserWithMock(data.user)));

      (storage === localStorage ? sessionStorage : localStorage).removeItem(
        TOKEN_KEY,
      );
      (storage === localStorage ? sessionStorage : localStorage).removeItem(
        USER_KEY,
      );

      setUser(mergeUserWithMock(data.user));
    } catch (err) {
      setError(err.response?.data?.msg || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
    setUser(null);
  };

  return { user, loading, error, signup, login, logout, setUser };
};
