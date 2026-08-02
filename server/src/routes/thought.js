import { Router } from "express";
import { prisma } from "../prisma.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { validate } from "../middleware/validate.js";
import { thoughtSchema } from "../validation/schemas.js";

export const thoughtRouter = Router();

thoughtRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const thought = await prisma.thought.upsert({
      where: { userId: req.userId },
      update: {},
      create: { userId: req.userId },
    });
    res.json(thought);
  }),
);

thoughtRouter.put(
  "/",
  validate(thoughtSchema),
  asyncHandler(async (req, res) => {
    const { text, open } = req.body;
    const thought = await prisma.thought.upsert({
      where: { userId: req.userId },
      update: { text, open },
      create: { userId: req.userId, text: text ?? "", open: open ?? true },
    });
    res.json(thought);
  }),
);
