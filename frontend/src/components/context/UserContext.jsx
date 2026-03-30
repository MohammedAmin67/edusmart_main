import React, { createContext, useContext, useState, useEffect } from "react";
import { userData as mockUserData } from "../../data/mockData";
import { useAvatarUpload } from "../../hooks/useAvatarUpload";
import API from "../../api/axios";

const UserContext = createContext();

const USER_KEY = "user";
const AUTH_PERSIST_KEY = "auth_persist"; // "local" | "session"
const LOGGED_OUT_KEY = "loggedOut"; // localStorage only
const LOGOUT_EVENT_KEY = "logout-event"; // localStorage only

function mergeUserWithMock(user) {
  if (!user) return null;
  return {
    ...mockUserData,
    ...user,
    stats: { ...mockUserData.stats, ...(user.stats || {}) },
  };
}

function getPersistMode() {
  return sessionStorage.getItem(AUTH_PERSIST_KEY) || "local";
}

function getStorageByMode(mode) {
  return mode === "session" ? sessionStorage : localStorage;
}

function clearAuthEverywhere() {
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem("token");
  sessionStorage.removeItem(USER_KEY);
  sessionStorage.removeItem("token");
  sessionStorage.removeItem(AUTH_PERSIST_KEY);
}

export const UserProvider = ({ children }) => {
  const [loading, setLoading] = useState(true);
  const [user, setUserRaw] = useState(null);

  const forceLogoutClientSide = () => {
    setUserRaw(null);
    clearAuthEverywhere();
    localStorage.setItem(LOGGED_OUT_KEY, "true");
    localStorage.setItem(LOGOUT_EVENT_KEY, String(Date.now()));
  };

  const logout = async () => {
    try {
      await API.post("/auth/logout").catch(() => {});
    } finally {
      forceLogoutClientSide();
    }
  };

  useEffect(() => {
    const handleForceLogout = () => forceLogoutClientSide();

    const handleStorage = (e) => {
      if (e.key === LOGOUT_EVENT_KEY) forceLogoutClientSide();
      if (e.key === LOGGED_OUT_KEY && e.newValue === "true")
        forceLogoutClientSide();
    };

    window.addEventListener("force-logout", handleForceLogout);
    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener("force-logout", handleForceLogout);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  const setUser = (u) => {
    const merged = mergeUserWithMock(u);
    setUserRaw(merged);

    if (merged) {
      localStorage.removeItem(LOGGED_OUT_KEY);
      localStorage.removeItem(LOGOUT_EVENT_KEY);

      const mode = getPersistMode();
      const storage = getStorageByMode(mode);

      localStorage.removeItem(USER_KEY);
      sessionStorage.removeItem(USER_KEY);

      storage.setItem(USER_KEY, JSON.stringify(merged));
    } else {
      localStorage.removeItem(USER_KEY);
      sessionStorage.removeItem(USER_KEY);
    }
  };

  useEffect(() => {
    const initializeUser = async () => {
      try {
        if (localStorage.getItem(LOGGED_OUT_KEY) === "true") {
          setUserRaw(null);
          clearAuthEverywhere();
          setLoading(false);
          return;
        }

        const savedUser =
          sessionStorage.getItem(USER_KEY) || localStorage.getItem(USER_KEY);

        if (savedUser) {
          try {
            setUserRaw(mergeUserWithMock(JSON.parse(savedUser)));
          } catch {
            // ignore parse errors
          }
        }

        // server truth
        try {
          const res = await API.get("/users/me");
          setUser(res.data);
        } catch (err) {
          if (err.response?.status === 401) {
            setUser(null);
            clearAuthEverywhere();
          }
        }
      } catch (error) {
        console.error("Error initializing user:", error);
        setUser(null);
        clearAuthEverywhere();
      } finally {
        setLoading(false);
      }
    };

    initializeUser();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const uploadAvatar = useAvatarUpload();

  const updateAvatar = async (file) => {
    const updatedData = await uploadAvatar(file);
    if (!updatedData) throw new Error("No data from avatar upload");
    setUser(updatedData);
  };

  return (
    <UserContext.Provider
      value={{ user, setUser, updateAvatar, loading, logout }}
    >
      {children}
    </UserContext.Provider>
  );
};

export const useUser = () => {
  const context = useContext(UserContext);
  if (!context) throw new Error("useUser must be used within a UserProvider");
  return context;
};
