const getAuthURL = () => {
  if (process.env.NEXT_PUBLIC_API_URL) {
    return `${process.env.NEXT_PUBLIC_API_URL.replace(/\/$/, '')}/auth`;
  }
  if (typeof window !== "undefined") {
    return `http://${window.location.hostname}:5000/api/auth`;
  }
  return "http://localhost:5000/api/auth";
};

const getAPI = () => getAuthURL();

const SESSION_DURATION = 8 * 60 * 60 * 1000; // 8 jam dalam milidetik
const SESSION_MAX_AGE_SEC = 8 * 60 * 60;
const AUTH_COOKIE_NAME = "gp_auth";

export const syncAuthCookie = (active) => {
  if (typeof document === "undefined") return;
  const secureAttr = typeof window !== "undefined" && window.location.protocol === "https:" ? "; Secure" : "";
  if (active) {
    document.cookie = `${AUTH_COOKIE_NAME}=1; path=/; max-age=${SESSION_MAX_AGE_SEC}; SameSite=Lax${secureAttr}`;
  } else {
    document.cookie = `${AUTH_COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax${secureAttr}`;
  }
};

const postAuthJson = async (endpoint, payload) => {
  const url = `${getAPI()}${endpoint}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data?.message || `Request failed with status code ${res.status}`);
    err.response = { status: res.status, data };
    throw err;
  }
  return data;
};

export const registerUser = async (userData) => {
  return postAuthJson("/register", userData);
};

export const loginUser = async (credentials) => {
  try {
    const data = await postAuthJson("/login", credentials);
    if (data.token) {
      setAuthToken(data.token, data.user, data.loginAt);
    }
    return data;
  } catch (error) {
    console.error("Login request failed:", error.message, "URL:", `${getAPI()}/login`);
    throw error;
  }
};

export const logoutUser = () => {
  if (typeof window !== "undefined") {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("loginAt");
    syncAuthCookie(false);
  }
};

export const setAuthToken = (token, user, loginAt) => {
  if (typeof window !== "undefined") {
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(user));
    localStorage.setItem("loginAt", String(loginAt || Date.now()));
    syncAuthCookie(true);
  }
};

export const getToken = () => {
  if (typeof window !== "undefined") {
    // Cek apakah session expired
    if (isSessionExpired()) {
      logoutUser();
      return null;
    }
    return localStorage.getItem("token");
  }
  return null;
};

export const getUserContext = () => {
  if (typeof window !== "undefined") {
    const userStr = localStorage.getItem("user");
    if (userStr) return JSON.parse(userStr);
  }
  return null;
};

export const isSessionExpired = () => {
  if (typeof window !== "undefined") {
    const loginAt = localStorage.getItem("loginAt");
    if (!loginAt) return false; // Jika tidak ada loginAt, biarkan token valid (backward compat)
    const elapsed = Date.now() - parseInt(loginAt, 10);
    return elapsed > SESSION_DURATION;
  }
  return false;
};

// Update user context di localStorage (setelah edit profil)
export const updateUserContext = (updates) => {
  if (typeof window !== "undefined") {
    const current = getUserContext();
    if (current) {
      const updated = { ...current, ...updates };
      localStorage.setItem("user", JSON.stringify(updated));
      window.dispatchEvent(new Event("userContextUpdated"));
    }
  }
};
