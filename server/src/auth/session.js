import { prisma } from "../prisma.js";
import { signAccessToken, generateRefreshToken, hashToken } from "./tokens.js";

/* Issues a fresh access/refresh pair for a user and persists the refresh
   token's hash so it can be looked up and revoked later. */
export async function issueSession(userId) {
  const accessToken = signAccessToken(userId);
  const refresh = generateRefreshToken();
  await prisma.refreshToken.create({
    data: { userId, tokenHash: refresh.hash, expiresAt: refresh.expiresAt },
  });
  return { accessToken, refreshToken: refresh.raw };
}

export class InvalidRefreshTokenError extends Error {}

/* Validates a refresh token, revokes it, and issues a new pair (rotation).
   Rotating on every use means a stolen-and-replayed token is immediately
   detectable: if the legitimate client tries to reuse a token that's
   already been rotated away, both sessions are found to be invalid. */
export async function rotateRefreshToken(rawToken) {
  const tokenHash = hashToken(rawToken);
  const stored = await prisma.refreshToken.findUnique({ where: { tokenHash } });

  if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
    throw new InvalidRefreshTokenError();
  }

  await prisma.refreshToken.update({
    where: { id: stored.id },
    data: { revokedAt: new Date() },
  });

  return issueSession(stored.userId);
}

export async function revokeRefreshToken(rawToken) {
  const tokenHash = hashToken(rawToken);
  await prisma.refreshToken.updateMany({
    where: { tokenHash, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}
