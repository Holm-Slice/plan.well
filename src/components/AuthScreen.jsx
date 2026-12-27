import React, { useState } from "react";
import { useAuth } from "../state/AuthContext";

export default function AuthScreen() {
  const { signup, login } = useAuth();
  const [mode, setMode] = useState("login"); // "login" | "signup"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      if (mode === "signup") await signup(email, password);
      else await login(email, password);
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-fuji-paper px-4">
      <div className="w-full max-w-sm rounded-xl border border-fuji-border bg-fuji-content-bg p-6 shadow-sm">
        <h1 className="mb-1 text-xl font-semibold text-fuji-text-dark">
          {mode === "login" ? "Welcome back" : "Create your account"}
        </h1>
        <p className="mb-6 text-sm text-fuji-text-medium">
          plan.well — one day at a time.
        </p>

        <div className="mb-5 flex flex-col gap-2">
          <button
            type="button"
            disabled
            title="Add a Google OAuth Client ID to enable"
            className="flex items-center justify-center gap-2 rounded border border-fuji-border bg-fuji-paper px-3 py-2 text-sm font-medium text-fuji-text-light opacity-60"
          >
            Continue with Google
          </button>
          <button
            type="button"
            disabled
            title="Add Apple Sign In credentials to enable"
            className="flex items-center justify-center gap-2 rounded border border-fuji-border bg-fuji-paper px-3 py-2 text-sm font-medium text-fuji-text-light opacity-60"
          >
            Continue with Apple
          </button>
        </div>

        <div className="mb-5 flex items-center gap-3 text-xs text-fuji-text-light">
          <div className="h-px flex-1 bg-fuji-border" />
          or with email
          <div className="h-px flex-1 bg-fuji-border" />
        </div>

        <form onSubmit={submit} className="flex flex-col gap-3">
          <input
            type="email"
            required
            autoComplete="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded border border-fuji-border bg-fuji-paper px-3 py-2 text-sm text-fuji-text-dark focus:border-fuji-sunset-orange focus:outline-none"
          />
          <input
            type="password"
            required
            minLength={8}
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="rounded border border-fuji-border bg-fuji-paper px-3 py-2 text-sm text-fuji-text-dark focus:border-fuji-sunset-orange focus:outline-none"
          />

          {error && <p className="text-sm text-fuji-pagoda-red">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="mt-1 rounded bg-fuji-sunset-orange px-3 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60"
          >
            {submitting
              ? "Please wait…"
              : mode === "login"
                ? "Log in"
                : "Sign up"}
          </button>
        </form>

        <button
          type="button"
          onClick={() => {
            setError("");
            setMode((m) => (m === "login" ? "signup" : "login"));
          }}
          className="mt-4 w-full text-center text-sm text-fuji-text-medium hover:underline"
        >
          {mode === "login"
            ? "Need an account? Sign up"
            : "Already have an account? Log in"}
        </button>
      </div>
    </div>
  );
}
