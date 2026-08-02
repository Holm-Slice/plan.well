import "dotenv/config";
import express from "express";
import cors from "cors";
import { authRouter } from "./routes/auth.js";
import { eventsRouter } from "./routes/events.js";
import { dayNotesRouter } from "./routes/dayNotes.js";
import { weekMemosRouter } from "./routes/weekMemos.js";
import { goalsRouter } from "./routes/goals.js";
import { thoughtRouter } from "./routes/thought.js";
import { requireAuth } from "./middleware/requireAuth.js";

const app = express();
app.use(cors());
app.use(express.json());

app.get("/health", (req, res) => res.json({ ok: true }));

app.use("/auth", authRouter);

app.use("/events", requireAuth, eventsRouter);
app.use("/day-notes", requireAuth, dayNotesRouter);
app.use("/week-memos", requireAuth, weekMemosRouter);
app.use("/goals", requireAuth, goalsRouter);
app.use("/thought", requireAuth, thoughtRouter);

const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`API listening on :${port}`));
