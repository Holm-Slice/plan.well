import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { authApi } from "../api/client";
import { tokenStore } from "../api/tokenStore";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | authenticated | unauthenticated

  /* On load, trade a persisted refresh token for a fresh session instead of
     trusting anything left in memory (there's nothing — access tokens are
     never persisted). */
  useEffect(() => {
    const existingRefresh = tokenStore.getRefreshToken();
    if (!existingRefresh) {
      setStatus("unauthenticated");
      return;
    }
    authApi
      .refresh()
      .then(() => authApi.me())
      .then((me) => {
        setUser(me);
        setStatus("authenticated");
      })
      .catch(() => setStatus("unauthenticated"));
  }, []);

  const applySession = (session) => {
    tokenStore.setSession(session);
    setUser(session.user);
    setStatus("authenticated");
  };

  const signup = async (email, password) => {
    applySession(await authApi.signup(email, password));
  };

  const login = async (email, password) => {
    applySession(await authApi.login(email, password));
  };

  const loginWithGoogle = async (idToken) => {
    applySession(await authApi.loginWithGoogle(idToken));
  };

  const loginWithApple = async (idToken) => {
    applySession(await authApi.loginWithApple(idToken));
  };

  /* lets the planner finish saving first; it returns false to cancel */
  const beforeLogout = useRef(null);
  const setBeforeLogout = useCallback((fn) => {
    beforeLogout.current = fn;
  }, []);

  const logout = async () => {
    if (beforeLogout.current && !(await beforeLogout.current())) return;
    const refreshToken = tokenStore.getRefreshToken();
    tokenStore.clear();
    setUser(null);
    setStatus("unauthenticated");
    if (refreshToken) authApi.logout(refreshToken).catch(() => {});
  };

  const value = {
    user,
    status,
    isAuthenticated: status === "authenticated",
    signup,
    login,
    loginWithGoogle,
    loginWithApple,
    logout,
    setBeforeLogout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}
