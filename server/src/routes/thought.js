import { Router } from "express";
import { prisma } from "../prisma.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { validate } from "../middleware/validate.js";
import { thoughtSchema } from "../validation/schemas.js";

export const thoughtRouter = Router();

thoughtRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const thoughts = await prisma.thought.findMany({
      where: { userId: req.userId },
      orderBy: { date: "asc" },
    });
    res.json(thoughts);
  }),
);

/* upsert a single day's reflection */
thoughtRouter.put(
  "/",
  validate(thoughtSchema),
  asyncHandler(async (req, res) => {
    const { date, text, open } = req.body;
    const thought = await prisma.thought.upsert({
      where: { userId_date: { userId: req.userId, date } },
      update: { text, open },
      create: { userId: req.userId, date, text, open },
    });
    res.json(thought);
  }),
);
