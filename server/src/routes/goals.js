import { Router } from "express";
import { prisma } from "../prisma.js";

export const goalsRouter = Router();

/* ?date=YYYY-MM-DD for daily goals, omit for weekly goals (date IS NULL) */
goalsRouter.get("/", async (req, res) => {
  const { date } = req.query;
  const goals = await prisma.goal.findMany({
    where: { userId: req.userId, date: date ?? null },
    orderBy: { position: "asc" },
  });
  res.json(goals);
});

goalsRouter.post("/", async (req, res) => {
  const { date, text, position } = req.body;
  const goal = await prisma.goal.create({
    data: {
      userId: req.userId,
      date: date ?? null,
      text: text || "",
      position: position ?? 0,
    },
  });
  res.status(201).json(goal);
});

goalsRouter.patch("/:id", async (req, res) => {
  const existing = await prisma.goal.findUnique({ where: { id: req.params.id } });
  if (!existing || existing.userId !== req.userId) {
    return res.status(404).json({ error: "Not found" });
  }

  const { text, completed, position } = req.body;
  const goal = await prisma.goal.update({
    where: { id: req.params.id },
    data: { text, completed, position },
  });
  res.json(goal);
});

goalsRouter.delete("/:id", async (req, res) => {
  const existing = await prisma.goal.findUnique({ where: { id: req.params.id } });
  if (!existing || existing.userId !== req.userId) {
    return res.status(404).json({ error: "Not found" });
  }

  await prisma.goal.delete({ where: { id: req.params.id } });
  res.status(204).end();
});
