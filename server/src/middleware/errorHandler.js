import { ZodError } from "zod";
import { Prisma } from "@prisma/client";

export function notFound(req, res) {
  res.status(404).json({ error: "Not found" });
}

/* Centralized error handler — must be registered last. Logs the full error
   server-side but never leaks internals (stack traces, SQL, file paths) to
   the client. */
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: "Invalid request",
      details: err.issues.map((i) => ({
        path: i.path.join("."),
        message: i.message,
      })),
    });
  }

  if (err.type === "entity.too.large") {
    return res.status(413).json({ error: "Request body too large" });
  }

  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Malformed JSON" });
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      return res.status(409).json({ error: "Already exists" });
    }
    if (err.code === "P2025") {
      return res.status(404).json({ error: "Not found" });
    }
  }

  console.error(err);
  res.status(500).json({ error: "Internal server error" });
}
