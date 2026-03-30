import API from "../api/axios";

const TOKEN_KEY = "token";
const USER_KEY = "user";

/**
 * Helper: pick where to persist auth state.
 * - rememberMe=true  => localStorage (persists across browser restarts)
 * - rememberMe=false => sessionStorage (cleared when the tab/window closes)
 */
function getAuthStorage(rememberMe) {
  return rememberMe ? localStorage : sessionStorage;
}

/**
 * Helper: clear auth from both storages to avoid "still remembered"
 */
function clearAuthFromAllStorage() {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  } catch {}

  try {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
  } catch {}
}

const authService = {
  // Register new user (defaults to persistent)
  register: async (userData, { rememberMe = true } = {}) => {
    try {
      const response = await API.post("/auth/signup", userData);

      // Clear old auth first
      clearAuthFromAllStorage();

      const storage = getAuthStorage(rememberMe);

      if (response.data.token) {
        storage.setItem(TOKEN_KEY, response.data.token);
      }
      if (response.data.user) {
        storage.setItem(USER_KEY, JSON.stringify(response.data.user));
      }

      return response.data;
    } catch (error) {
      throw error.response?.data || { msg: "Registration failed" };
    }
  },

  // ✅ Login user (supports rememberMe)
  login: async (credentials, { rememberMe = true } = {}) => {
    try {
      const response = await API.post("/auth/login", credentials);

      // Clear auth in both places so unchecked "remember me" never
      // accidentally uses previously-stored localStorage token/user.
      clearAuthFromAllStorage();

      const storage = getAuthStorage(rememberMe);

      if (response.data.token) {
        storage.setItem(TOKEN_KEY, response.data.token);
      }
      if (response.data.user) {
        storage.setItem(USER_KEY, JSON.stringify(response.data.user));
      }

      return response.data;
    } catch (error) {
      throw error.response?.data || { msg: "Login failed" };
    }
  },

  // Optional helper: read auth user from whichever storage has it
  // (useful in UserContext on page refresh)
  getStoredUser: () => {
    const userStr =
      sessionStorage.getItem(USER_KEY) || localStorage.getItem(USER_KEY);
    try {
      return userStr ? JSON.parse(userStr) : null;
    } catch {
      return null;
    }
  },

  // Optional helper: read token from whichever storage has it
  getStoredToken: () => {
    return (
      sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY) || ""
    );
  },

  // Get current user (server truth, usually via cookie/JWT)
  getCurrentUser: async () => {
    try {
      const response = await API.get("/users/me");
      return response.data;
    } catch (error) {
      throw error.response?.data || { msg: "Failed to get user" };
    }
  },

  // Logout
  logout: async () => {
    try {
      await API.post("/auth/logout");
    } catch (error) {
      // ignore; still clear local/session state
    } finally {
      clearAuthFromAllStorage();
      sessionStorage.setItem("loggedOut", "true");
    }
  },
};

export default authService;
