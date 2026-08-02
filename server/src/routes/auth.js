import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "../prisma.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { validate } from "../middleware/validate.js";
import { signupSchema, loginSchema } from "../validation/schemas.js";

export const authRouter = Router();

/* Constant-effort placeholder hash so a login attempt for a non-existent
   email still pays the bcrypt cost — otherwise the fast early-return leaks,
   via response timing, whether an email is registered. Generated once at
   startup so it's a valid hash but matches no real password. */
const DUMMY_HASH = bcrypt.hashSync("dummy-password-for-timing-parity", 12);

function signToken(userId) {
  return jwt.sign({ sub: userId }, process.env.JWT_SECRET, {
    expiresIn: "30d",
  });
}

authRouter.post(
  "/signup",
  validate(signupSchema),
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(409).json({ error: "Email already in use" });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: { email, passwordHash, thought: { create: {} } },
    });

    res.status(201).json({ token: signToken(user.id), email: user.email });
  }),
);

authRouter.post(
  "/login",
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });

    const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !ok) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    res.json({ token: signToken(user.id), email: user.email });
  }),
);
