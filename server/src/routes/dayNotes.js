import { Router } from "express";
import { prisma } from "../prisma.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { validate } from "../middleware/validate.js";
import { dayNoteSchema } from "../validation/schemas.js";

export const dayNotesRouter = Router();

dayNotesRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const notes = await prisma.dayNote.findMany({
      where: { userId: req.userId },
    });
    res.json(notes);
  }),
);

/* upsert a single hour's note */
dayNotesRouter.put(
  "/",
  validate(dayNoteSchema),
  asyncHandler(async (req, res) => {
    const { date, hour, text } = req.body;
    const note = await prisma.dayNote.upsert({
      where: { userId_date_hour: { userId: req.userId, date, hour } },
      update: { text },
      create: { userId: req.userId, date, hour, text },
    });
    res.json(note);
  }),
);
