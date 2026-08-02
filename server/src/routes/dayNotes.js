import { Router } from "express";
import { prisma } from "../prisma.js";

export const dayNotesRouter = Router();

dayNotesRouter.get("/", async (req, res) => {
  const notes = await prisma.dayNote.findMany({ where: { userId: req.userId } });
  res.json(notes);
});

/* upsert a single hour's note */
dayNotesRouter.put("/", async (req, res) => {
  const { date, hour, text } = req.body;
  const note = await prisma.dayNote.upsert({
    where: { userId_date_hour: { userId: req.userId, date, hour } },
    update: { text },
    create: { userId: req.userId, date, hour, text },
  });
  res.json(note);
});
