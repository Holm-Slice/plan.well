import crypto from "node:crypto";
import jwt from "jsonwebtoken";

const ACCESS_TOKEN_TTL = "15m";
const REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

export function signAccessToken(userId) {
  return jwt.sign({ sub: userId }, process.env.JWT_SECRET, {
    expiresIn: ACCESS_TOKEN_TTL,
  });
}

/* Refresh tokens are opaque random values, not JWTs — only their SHA-256
   hash is persisted, so a database leak alone can't be replayed as a
   working token. The raw value is returned to the client exactly once. */
export function generateRefreshToken() {
  const raw = crypto.randomBytes(48).toString("hex");
  return {
    raw,
    hash: hashToken(raw),
    expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
  };
}

export function hashToken(raw) {
  return crypto.createHash("sha256").update(raw).digest("hex");
}
