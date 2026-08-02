import { Router } from "express";
import { prisma } from "../prisma.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { validate } from "../middleware/validate.js";
import { weekMemoSchema } from "../validation/schemas.js";

export const weekMemosRouter = Router();

weekMemosRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const memos = await prisma.weekMemo.findMany({
      where: { userId: req.userId },
    });
    res.json(memos);
  }),
);

/* upsert a single day's memo */
weekMemosRouter.put(
  "/",
  validate(weekMemoSchema),
  asyncHandler(async (req, res) => {
    const { date, text } = req.body;
    const memo = await prisma.weekMemo.upsert({
      where: { userId_date: { userId: req.userId, date } },
      update: { text },
      create: { userId: req.userId, date, text },
    });
    res.json(memo);
  }),
);
