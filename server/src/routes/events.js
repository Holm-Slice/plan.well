import { Router } from "express";
import { prisma } from "../prisma.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { validate } from "../middleware/validate.js";
import {
  eventCreateSchema,
  eventUpdateSchema,
  idParamSchema,
} from "../validation/schemas.js";

export const eventsRouter = Router();

eventsRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const events = await prisma.event.findMany({
      where: { userId: req.userId },
      orderBy: [{ start: "asc" }, { startTime: "asc" }],
    });
    res.json(events);
  }),
);

eventsRouter.post(
  "/",
  validate(eventCreateSchema),
  asyncHandler(async (req, res) => {
    const event = await prisma.event.create({
      data: { userId: req.userId, ...req.body },
    });
    res.status(201).json(event);
  }),
);

/* Create or replace by client-generated id, so retries are harmless. An id
   owned by someone else matches no row here and then fails as a duplicate. */
eventsRouter.put(
  "/:id",
  validate(idParamSchema, "params"),
  validate(eventCreateSchema),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { count } = await prisma.event.updateMany({
      where: { id, userId: req.userId },
      data: req.body,
    });
    if (count === 0) {
      await prisma.event.create({
        data: { ...req.body, id, userId: req.userId },
      });
    }
    res.status(204).end();
  }),
);

eventsRouter.patch(
  "/:id",
  validate(eventUpdateSchema),
  asyncHandler(async (req, res) => {
    const existing = await prisma.event.findUnique({
      where: { id: req.params.id },
    });
    if (!existing || existing.userId !== req.userId) {
      return res.status(404).json({ error: "Not found" });
    }

    const event = await prisma.event.update({
      where: { id: req.params.id },
      data: req.body,
    });
    res.json(event);
  }),
);

eventsRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const existing = await prisma.event.findUnique({
      where: { id: req.params.id },
    });
    if (!existing || existing.userId !== req.userId) {
      return res.status(404).json({ error: "Not found" });
    }

    await prisma.event.delete({ where: { id: req.params.id } });
    res.status(204).end();
  }),
);
