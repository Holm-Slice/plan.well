import { Router } from "express";
import { prisma } from "../prisma.js";

export const thoughtRouter = Router();

thoughtRouter.get("/", async (req, res) => {
  const thought = await prisma.thought.upsert({
    where: { userId: req.userId },
    update: {},
    create: { userId: req.userId },
  });
  res.json(thought);
});

thoughtRouter.put("/", async (req, res) => {
  const { text, open } = req.body;
  const thought = await prisma.thought.upsert({
    where: { userId: req.userId },
    update: { text, open },
    create: { userId: req.userId, text: text ?? "", open: open ?? true },
  });
  res.json(thought);
});
