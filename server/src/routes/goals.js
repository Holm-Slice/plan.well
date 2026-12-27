import { Router } from "express";
import { prisma } from "../prisma.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { validate } from "../middleware/validate.js";
import {
  goalQuerySchema,
  goalCreateSchema,
  goalPutSchema,
  goalUpdateSchema,
  idParamSchema,
} from "../validation/schemas.js";

export const goalsRouter = Router();

/* ?date=YYYY-MM-DD for daily goals, omit for weekly goals (date IS NULL),
   ?all=true for every goal */
goalsRouter.get(
  "/",
  validate(goalQuerySchema, "query"),
  asyncHandler(async (req, res) => {
    const { date, all } = req.query;
    const goals = await prisma.goal.findMany({
      where: { userId: req.userId, ...(all ? {} : { date: date ?? null }) },
      orderBy: { position: "asc" },
    });
    res.json(goals);
  }),
);

goalsRouter.post(
  "/",
  validate(goalCreateSchema),
  asyncHandler(async (req, res) => {
    const { date, text, position } = req.body;
    const goal = await prisma.goal.create({
      data: { userId: req.userId, date: date ?? null, text, position },
    });
    res.status(201).json(goal);
  }),
);

/* Create or replace by client-generated id, so retries are harmless. An id
   owned by someone else matches no row here and then fails as a duplicate. */
goalsRouter.put(
  "/:id",
  validate(idParamSchema, "params"),
  validate(goalPutSchema),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { count } = await prisma.goal.updateMany({
      where: { id, userId: req.userId },
      data: req.body,
    });
    if (count === 0) {
      await prisma.goal.create({
        data: { ...req.body, id, userId: req.userId },
      });
    }
    res.status(204).end();
  }),
);

goalsRouter.patch(
  "/:id",
  validate(goalUpdateSchema),
  asyncHandler(async (req, res) => {
    const existing = await prisma.goal.findUnique({
      where: { id: req.params.id },
    });
    if (!existing || existing.userId !== req.userId) {
      return res.status(404).json({ error: "Not found" });
    }

    const goal = await prisma.goal.update({
      where: { id: req.params.id },
      data: req.body,
    });
    res.json(goal);
  }),
);

goalsRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const existing = await prisma.goal.findUnique({
      where: { id: req.params.id },
    });
    if (!existing || existing.userId !== req.userId) {
      return res.status(404).json({ error: "Not found" });
    }

    await prisma.goal.delete({ where: { id: req.params.id } });
    res.status(204).end();
  }),
);
