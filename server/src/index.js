import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { authRouter } from "./routes/auth.js";
import { eventsRouter } from "./routes/events.js";
import { dayNotesRouter } from "./routes/dayNotes.js";
import { weekMemosRouter } from "./routes/weekMemos.js";
import { goalsRouter } from "./routes/goals.js";
import { thoughtRouter } from "./routes/thought.js";
import { requireAuth } from "./middleware/requireAuth.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";

const app = express();

/* How many proxies in front of the app to trust for the client's address,
   which rate limiting keys on. Too low and visitors share a limit; too high
   and a forged X-Forwarded-For header evades it. Unset means no proxy. */
app.set("trust proxy", Number(process.env.TRUST_PROXY_HOPS) || 0);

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

app.get("/health", (req, res) => {
  /* Set LOG_PROXY_HEADERS=true briefly to work out TRUST_PROXY_HOPS. */
  if (process.env.LOG_PROXY_HEADERS === "true" && req.query.proxy)
    console.log("x-forwarded-for:", req.headers["x-forwarded-for"], "ip:", req.ip);
  res.json({ ok: true });
});

app.use("/auth", authRouter);

app.use("/events", requireAuth, eventsRouter);
app.use("/day-notes", requireAuth, dayNotesRouter);
app.use("/week-memos", requireAuth, weekMemosRouter);
app.use("/goals", requireAuth, goalsRouter);
app.use("/thought", requireAuth, thoughtRouter);

app.use(notFound);
app.use(errorHandler);

const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`API listening on :${port}`));
