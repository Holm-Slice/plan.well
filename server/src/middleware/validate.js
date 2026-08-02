/* Parses req[source] against a zod schema, replacing it with the parsed
   (and type-coerced) value. Throws via next(err) on failure so the
   centralized error handler can format a 400 response. */
export const validate =
  (schema, source = "body") =>
  (req, res, next) => {
    try {
      req[source] = schema.parse(req[source]);
      next();
    } catch (err) {
      next(err);
    }
  };
