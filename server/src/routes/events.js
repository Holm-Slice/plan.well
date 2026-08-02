import { Router } from "express";
import { prisma } from "../prisma.js";

export const eventsRouter = Router();

eventsRouter.get("/", async (req, res) => {
  const events = await prisma.event.findMany({
    where: { userId: req.userId },
    orderBy: [{ start: "asc" }, { startTime: "asc" }],
  });
  res.json(events);
});

eventsRouter.post("/", async (req, res) => {
  const { title, start, end, startTime, endTime, color, notes } = req.body;
  const event = await prisma.event.create({
    data: {
      userId: req.userId,
      title,
      start,
      end,
      startTime,
      endTime,
      color,
      notes: notes || [],
    },
  });
  res.status(201).json(event);
});

eventsRouter.patch("/:id", async (req, res) => {
  const existing = await prisma.event.findUnique({
    where: { id: req.params.id },
  });
  if (!existing || existing.userId !== req.userId) {
    return res.status(404).json({ error: "Not found" });
  }

  const { title, start, end, startTime, endTime, color, notes } = req.body;
  const event = await prisma.event.update({
    where: { id: req.params.id },
    data: { title, start, end, startTime, endTime, color, notes },
  });
  res.json(event);
});

eventsRouter.delete("/:id", async (req, res) => {
  const existing = await prisma.event.findUnique({
    where: { id: req.params.id },
  });
  if (!existing || existing.userId !== req.userId) {
    return res.status(404).json({ error: "Not found" });
  }

  await prisma.event.delete({ where: { id: req.params.id } });
  res.status(204).end();
});
