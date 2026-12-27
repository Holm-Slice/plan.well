/* Holds the current session's tokens outside of React so the API client can
   read/update them without a hook. The access token lives in memory only
   (never persisted — it's short-lived and re-derived from the refresh token
   on load); the refresh token is persisted so a reload doesn't force a
   fresh login. */

const REFRESH_KEY = "authRefreshToken";

let accessToken = null;
let refreshToken = localStorage.getItem(REFRESH_KEY);
const listeners = new Set();

function notify() {
  listeners.forEach((fn) => fn());
}

export const tokenStore = {
  getAccessToken: () => accessToken,
  setAccessToken(token) {
    accessToken = token;
    notify();
  },
  getRefreshToken: () => refreshToken,
  setRefreshToken(token) {
    refreshToken = token;
    if (token) localStorage.setItem(REFRESH_KEY, token);
    else localStorage.removeItem(REFRESH_KEY);
    notify();
  },
  setSession({ accessToken: at, refreshToken: rt }) {
    accessToken = at;
    refreshToken = rt;
    localStorage.setItem(REFRESH_KEY, rt);
    notify();
  },
  clear() {
    accessToken = null;
    refreshToken = null;
    localStorage.removeItem(REFRESH_KEY);
    notify();
  },
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
};
