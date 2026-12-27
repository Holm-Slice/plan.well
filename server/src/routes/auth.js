import { Router } from "express";
import bcrypt from "bcryptjs";
import rateLimit from "express-rate-limit";
import { prisma } from "../prisma.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { validate } from "../middleware/validate.js";
import { requireAuth } from "../middleware/requireAuth.js";
import {
  signupSchema,
  loginSchema,
  refreshSchema,
  oauthSchema,
} from "../validation/schemas.js";
import {
  issueSession,
  rotateRefreshToken,
  revokeRefreshToken,
  InvalidRefreshTokenError,
} from "../auth/session.js";
import { googleEnabled, verifyGoogleIdToken } from "../auth/google.js";
import { appleEnabled, verifyAppleIdToken } from "../auth/apple.js";
import { findOrCreateOAuthUser } from "../auth/oauthUser.js";

export const authRouter = Router();

/* Constant-effort placeholder hash so a login attempt for a non-existent
   email still pays the bcrypt cost — otherwise the fast early-return leaks,
   via response timing, whether an email is registered. Generated once at
   startup so it's a valid hash but matches no real password. */
const DUMMY_HASH = bcrypt.hashSync("dummy-password-for-timing-parity", 12);

/* Strict: guards credential-guessing endpoints (password + OAuth token submission). */
const credentialLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
});

/* Looser: /refresh is called automatically by the client on every access-token
   expiry, so it needs headroom well beyond a human's login attempts. */
const sessionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 120,
  standardHeaders: true,
  legacyHeaders: false,
});

authRouter.post(
  "/signup",
  credentialLimiter,
  validate(signupSchema),
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(409).json({ error: "Email already in use" });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({ data: { email, passwordHash } });
    const session = await issueSession(user.id);

    res.status(201).json({ ...session, user: toPublicUser(user) });
  }),
);

authRouter.post(
  "/login",
  credentialLimiter,
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });

    const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !user.passwordHash || !ok) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const session = await issueSession(user.id);
    res.json({ ...session, user: toPublicUser(user) });
  }),
);

authRouter.post(
  "/refresh",
  sessionLimiter,
  validate(refreshSchema),
  asyncHandler(async (req, res) => {
    try {
      const session = await rotateRefreshToken(req.body.refreshToken);
      res.json(session);
    } catch (err) {
      if (err instanceof InvalidRefreshTokenError) {
        return res.status(401).json({ error: "Invalid or expired refresh token" });
      }
      throw err;
    }
  }),
);

authRouter.post(
  "/logout",
  validate(refreshSchema),
  asyncHandler(async (req, res) => {
    await revokeRefreshToken(req.body.refreshToken);
    res.status(204).end();
  }),
);

authRouter.get(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findUnique({ where: { id: req.userId } });
    if (!user) return res.status(404).json({ error: "Not found" });
    res.json(toPublicUser(user));
  }),
);

authRouter.post(
  "/google",
  credentialLimiter,
  validate(oauthSchema),
  asyncHandler(async (req, res) => {
    if (!googleEnabled) {
      return res.status(501).json({ error: "Google sign-in is not configured" });
    }
    const identity = await verifyGoogleIdToken(req.body.idToken);
    const user = await findOrCreateOAuthUser({ provider: "google", ...identity });
    const session = await issueSession(user.id);
    res.json({ ...session, user: toPublicUser(user) });
  }),
);

authRouter.post(
  "/apple",
  credentialLimiter,
  validate(oauthSchema),
  asyncHandler(async (req, res) => {
    if (!appleEnabled) {
      return res.status(501).json({ error: "Apple sign-in is not configured" });
    }
    const identity = await verifyAppleIdToken(req.body.idToken);
    const user = await findOrCreateOAuthUser({ provider: "apple", ...identity });
    const session = await issueSession(user.id);
    res.json({ ...session, user: toPublicUser(user) });
  }),
);

function toPublicUser(user) {
  return { id: user.id, email: user.email, name: user.name };
}
