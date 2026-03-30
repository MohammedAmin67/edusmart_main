import axios from "axios";
import { toast } from "react-hot-toast";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5002/api";

const API = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
});

const TOKEN_KEY = "token";
const USER_KEY = "user";

// must match UserContext keys (GLOBAL logout across tabs)
const LOGGED_OUT_KEY = "loggedOut"; // localStorage only
const LOGOUT_EVENT_KEY = "logout-event"; // localStorage timestamp

function getStoredToken() {
  return (
    sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY) || ""
  );
}

function clearAuthEverywhere() {
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
}

function isUsersMeRequest(response) {
  const url = response?.config?.url || "";
  // supports "/users/me" and full URLs (just in case)
  return url.includes("/users/me");
}

// Request interceptor
API.interceptors.request.use(
  (config) => {
    const token = getStoredToken();
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error),
);

// Response interceptor
API.interceptors.response.use(
  (response) => response,
  (error) => {
    const { response } = error;

    if (response) {
      switch (response.status) {
        case 401: {
          // Always clear cached auth
          clearAuthEverywhere();

          // ❗ Do NOT broadcast explicit logout for /users/me 401 (fresh tab / not logged in)
          if (!isUsersMeRequest(response)) {
            // IMPORTANT: use localStorage so new tabs also stop restoring
            localStorage.setItem(LOGGED_OUT_KEY, "true");
            localStorage.setItem(LOGOUT_EVENT_KEY, String(Date.now()));

            // log out current tab immediately
            window.dispatchEvent(new Event("force-logout"));

            // avoid double-toasts on /login
            if (window.location.pathname !== "/login") {
              toast.error("Session expired. Please login again.");
              window.location.href = "/login";
            }
          }

          break;
        }

        case 403:
          toast.error("Access denied. You do not have permission.");
          break;

        case 404:
          toast.error("Resource not found.");
          break;

        case 500:
          toast.error("Server error. Please try again later.");
          break;

        default:
          if (
            response.config?.url?.includes("/auth/login") &&
            response.status === 400
          ) {
            // do nothing (LoginPage handles it)
          } else {
            toast.error(response.data?.msg || "An error occurred");
          }
      }
    } else if (error.request) {
      toast.error("Network error. Please check your connection.");
    } else {
      toast.error("An unexpected error occurred.");
    }

    return Promise.reject(error);
  },
);

export default API;
