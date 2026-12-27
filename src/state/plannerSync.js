import { toRecords } from "./plannerData.js";

const SAVE_DELAY = 600;
const RETRY_DELAY = 5000;

/* Saves planner state to the API. `saved` mirrors what the server is known to
   hold; each pass sends only the rows that differ from it. Every write is an
   idempotent PUT or DELETE, so retrying after a lost response is safe. */
export function createPlannerSync({ initial, request, onStatus }) {
  const serialize = (r) => JSON.stringify(r.body);
  const saved = new Map(
    [...toRecords(initial)].map(([key, r]) => [
      key,
      { json: serialize(r), deletePath: r.deletePath },
    ]),
  );
  let data = initial;
  let timer = null;
  let running = null;
  let stopped = false;

  const pending = () => {
    const records = toRecords(data);
    const ops = [];
    records.forEach((r, key) => {
      const json = serialize(r);
      if (saved.get(key)?.json !== json) ops.push({ key, json, ...r });
    });
    saved.forEach(({ deletePath }, key) => {
      if (deletePath && !records.has(key))
        ops.push({ key, deletePath, remove: true });
    });
    return ops;
  };

  const send = async (op) => {
    if (op.remove) {
      try {
        await request(op.deletePath, { method: "DELETE" });
      } catch (err) {
        if (err.status !== 404) throw err; // already gone is fine
      }
      saved.delete(op.key);
    } else {
      await request(op.path, { method: "PUT", body: op.body });
      saved.set(op.key, { json: op.json, deletePath: op.deletePath });
    }
  };

  const schedule = (delay) => {
    clearTimeout(timer);
    if (!stopped) timer = setTimeout(flush, delay);
  };

  const run = async () => {
    const rejected = new Set(); // rows the server refused as invalid
    for (;;) {
      const op = pending().find((o) => !rejected.has(`${o.key}|${o.json}`));
      if (!op) break;
      onStatus("saving");
      try {
        await send(op);
      } catch (err) {
        if (err.status === 401) {
          onStatus("signed-out");
          return false;
        }
        if (err.status >= 400 && err.status < 500 && err.status !== 429) {
          // Retrying won't help; carry on so one bad row can't block the rest.
          rejected.add(`${op.key}|${op.json}`);
          continue;
        }
        onStatus("offline");
        schedule(RETRY_DELAY);
        return false;
      }
    }
    onStatus(rejected.size ? "rejected" : "saved");
    return rejected.size === 0;
  };

  /* Saves everything outstanding now. Resolves true once all of it is stored. */
  function flush() {
    clearTimeout(timer);
    running ??= run().finally(() => {
      running = null;
    });
    return running;
  }

  return {
    update(next) {
      if (next === data) return;
      data = next;
      if (pending().length) {
        onStatus("saving");
        schedule(SAVE_DELAY);
      } else if (!running) {
        clearTimeout(timer);
        onStatus("saved");
      }
    },
    flush,
    hasUnsaved: () => pending().length > 0,
    stop() {
      stopped = true;
      clearTimeout(timer);
    },
  };
}
