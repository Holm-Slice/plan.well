import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { authRouter } from "./routes/auth.js";
import { eventsRouter } from "./routes/events.js";
import { dayNotesRouter } from "./routes/dayNotes.js";
import { weekMemosRouter } from "./routes/weekMemos.js";
import { goalsRouter } from "./routes/goals.js";
import { thoughtRouter } from "./routes/thought.js";
import { requireAuth } from "./middleware/requireAuth.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";

const app = express();

/* Standard security headers (CSP is not needed here — this is a pure JSON API). */
app.use(helmet());

/* Bearer-token auth, not cookies, so cross-origin requests can't ride a
   victim's session — but still restrict to known frontends in production. */
const allowedOrigins = (process.env.ALLOWED_ORIGINS || "http://localhost:5173")
  .split(",")
  .map((o) => o.trim());
app.use(
  cors({
    origin: allowedOrigins,
  }),
);

app.use(express.json({ limit: "100kb" }));

/* Brute-force / credential-stuffing guard on auth endpoints. */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
});

app.get("/health", (req, res) => res.json({ ok: true }));

app.use("/auth", authLimiter, authRouter);

app.use("/events", requireAuth, eventsRouter);
app.use("/day-notes", requireAuth, dayNotesRouter);
app.use("/week-memos", requireAuth, weekMemosRouter);
app.use("/goals", requireAuth, goalsRouter);
app.use("/thought", requireAuth, thoughtRouter);

app.use(notFound);
app.use(errorHandler);

const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`API listening on :${port}`));
