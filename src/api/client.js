import { tokenStore } from "./tokenStore";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

class ApiError extends Error {
  constructor(status, body) {
    super(body?.error || `Request failed (${status})`);
    this.status = status;
    this.body = body;
  }
}

let refreshInFlight = null;

/* Exchanges the stored refresh token for a new session. Concurrent 401s
   share one in-flight refresh instead of racing to rotate the token
   multiple times (each rotation invalidates the previous refresh token). */
async function refreshSession() {
  if (!refreshInFlight) {
    refreshInFlight = rawFetch("/auth/refresh", {
      method: "POST",
      body: { refreshToken: tokenStore.getRefreshToken() },
    })
      .then((session) => {
        tokenStore.setSession(session);
        return session;
      })
      .catch((err) => {
        tokenStore.clear();
        throw err;
      })
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight;
}

async function rawFetch(path, { method = "GET", body, auth = false } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (auth) headers.Authorization = `Bearer ${tokenStore.getAccessToken()}`;

  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data);
  return data;
}

/* Authenticated request helper — attaches the access token and retries
   once, transparently, after a silent refresh if the server says it's
   expired. If the refresh token itself is invalid, the caller's request
   fails and tokenStore.clear() has already logged the user out. */
export async function apiFetch(path, options = {}) {
  try {
    return await rawFetch(path, { ...options, auth: true });
  } catch (err) {
    if (err instanceof ApiError && err.status === 401 && tokenStore.getRefreshToken()) {
      await refreshSession();
      return rawFetch(path, { ...options, auth: true });
    }
    throw err;
  }
}

export const authApi = {
  signup: (email, password) =>
    rawFetch("/auth/signup", { method: "POST", body: { email, password } }),
  login: (email, password) =>
    rawFetch("/auth/login", { method: "POST", body: { email, password } }),
  loginWithGoogle: (idToken) =>
    rawFetch("/auth/google", { method: "POST", body: { idToken } }),
  loginWithApple: (idToken) =>
    rawFetch("/auth/apple", { method: "POST", body: { idToken } }),
  refresh: refreshSession,
  logout: (refreshToken) =>
    rawFetch("/auth/logout", { method: "POST", body: { refreshToken } }),
  me: () => rawFetch("/auth/me", { auth: true }),
};

export { ApiError };
