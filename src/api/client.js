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

const userIdOf = (accessToken) =>
  JSON.parse(atob(accessToken.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")))
    .sub;

async function rotateSession() {
  const refreshToken = tokenStore.getRefreshToken();
  if (!refreshToken) throw new ApiError(401, { error: "Signed out" });
  const previous = tokenStore.getAccessToken();
  try {
    const session = await rawFetch("/auth/refresh", {
      method: "POST",
      body: { refreshToken },
    });
    tokenStore.setSession(session);
    if (previous && userIdOf(previous) !== userIdOf(session.accessToken)) {
      /* Another tab signed in as someone else. Reload rather than let this
         tab save one person's planner into the other's account. */
      window.location.reload();
      throw new ApiError(401, { error: "Signed in as a different account" });
    }
    return session;
  } catch (err) {
    // Only a rejected token ends the session; a network blip must not.
    if (err.status === 401 && tokenStore.getRefreshToken() === refreshToken)
      tokenStore.clear();
    throw err;
  }
}

/* Exchanges the stored refresh token for a new session. Each rotation
   invalidates the previous token, so concurrent 401s share one refresh, and
   a lock makes tabs take turns. */
function refreshSession() {
  refreshInFlight ??= (
    navigator.locks
      ? navigator.locks.request("auth-refresh", rotateSession)
      : rotateSession()
  ).finally(() => {
    refreshInFlight = null;
  });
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

export const plannerApi = {
  async load() {
    const [events, dayNotes, weekMemos, goals, thoughts] = await Promise.all([
      apiFetch("/events"),
      apiFetch("/day-notes"),
      apiFetch("/week-memos"),
      apiFetch("/goals?all=true"),
      apiFetch("/thought"),
    ]);
    return { events, dayNotes, weekMemos, goals, thoughts };
  },
  request: apiFetch,
};

export { ApiError };
