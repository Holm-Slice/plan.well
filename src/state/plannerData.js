/* Pure helpers that translate between the planner's in-memory shape, the
   API's flat records, and the localStorage format used before accounts. */
import { COLORS, isoDay } from "../components/timeGrid.js";

export const emptyPlanner = () => ({
  events: [],
  dayNotes: {}, // { [date]: { [hour]: text } }
  weekMemos: {}, // { [date]: text }
  weeklyGoals: [], // [{ id, text, completed }]
  dailyGoals: {}, // { [date]: [{ id, text, completed }] }
  thoughts: {}, // { [date]: { text, open } }
});

export function fromServer({ events, dayNotes, weekMemos, goals, thoughts }) {
  const data = emptyPlanner();
  data.events = events.map(
    ({ id, title, start, end, startTime, endTime, color, notes }) => ({
      id,
      title,
      start,
      end,
      startTime,
      endTime,
      color,
      notes,
    }),
  );
  dayNotes.forEach(({ date, hour, text }) => {
    (data.dayNotes[date] ??= {})[hour] = text;
  });
  weekMemos.forEach(({ date, text }) => {
    data.weekMemos[date] = text;
  });
  goals.forEach(({ id, date, text, completed }) => {
    const list = date ? (data.dailyGoals[date] ??= []) : data.weeklyGoals;
    list.push({ id, text, completed });
  });
  thoughts.forEach(({ date, text, open }) => {
    data.thoughts[date] = { text, open };
  });
  return data;
}

/* Flattens planner state to Map<key, { path, body, deletePath? }>, one entry
   per database row, so changes can be found by comparing row by row. */
export function toRecords(data) {
  const records = new Map();
  data.events.forEach(({ id, ...body }) => {
    const path = `/events/${id}`;
    records.set(`event:${id}`, { path, body, deletePath: path });
  });
  const addGoals = (list, date) =>
    list.forEach(({ id, text, completed }, position) => {
      const path = `/goals/${id}`;
      records.set(`goal:${id}`, {
        path,
        body: { date, text, completed, position },
        deletePath: path,
      });
    });
  addGoals(data.weeklyGoals, null);
  Object.entries(data.dailyGoals).forEach(([date, l]) => addGoals(l, date));
  Object.entries(data.dayNotes).forEach(([date, hours]) =>
    Object.entries(hours).forEach(([hour, text]) =>
      records.set(`note:${date}:${hour}`, {
        path: "/day-notes",
        body: { date, hour: Number(hour), text },
      }),
    ),
  );
  Object.entries(data.weekMemos).forEach(([date, text]) =>
    records.set(`memo:${date}`, { path: "/week-memos", body: { date, text } }),
  );
  Object.entries(data.thoughts).forEach(([date, { text, open }]) =>
    records.set(`thought:${date}`, {
      path: "/thought",
      body: { date, text, open },
    }),
  );
  return records;
}

/* ——— import of pre-account localStorage data ——— */

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^\d{2}:\d{2}$/;
const COLOR = /^#[0-9a-fA-F]{6}$/;
const newId = () => crypto.randomUUID();

/* Reads the old localStorage keys (never writes them). Returns null when
   there is nothing worth importing. */
export function readLegacy(storage) {
  const read = (key, fallback) => {
    try {
      return JSON.parse(storage.getItem(key)) ?? fallback;
    } catch {
      return fallback;
    }
  };
  const datedEntries = (key) =>
    Object.entries(read(key, {})).filter(([date]) => DATE.test(date));
  const goals = (list) =>
    (Array.isArray(list) ? list : [])
      .filter((g) => g?.text?.trim())
      .map((g) => ({ id: newId(), text: g.text, completed: !!g.completed }));

  const data = emptyPlanner();

  const rawEvents = storage.getItem("hoboEvents")
    ? read("hoboEvents", [])
    : [...read("hoboMonthEvents", []), ...read("hoboWeekEvents", [])];
  const byOldId = new Map(rawEvents.map((e) => [e.id, e]));
  data.events = [...byOldId.values()]
    .filter((e) => DATE.test(e.start))
    .map((e) => ({
      id: newId(),
      title: String(e.title ?? "").trim() || "Untitled",
      start: e.start,
      end: DATE.test(e.end) ? e.end : e.start,
      startTime: TIME.test(e.startTime) ? e.startTime : "09:00",
      endTime: TIME.test(e.endTime) ? e.endTime : "10:00",
      color: COLOR.test(e.color) ? e.color : COLORS[0].bg,
      notes: Array.isArray(e.notes)
        ? e.notes.filter((n) => typeof n === "string")
        : [],
    }));

  datedEntries("hoboDayNotes").forEach(([date, hours]) => {
    if (!hours || typeof hours !== "object") return;
    const kept = Object.entries(hours).filter(
      ([, t]) => typeof t === "string" && t.trim(),
    );
    if (kept.length) data.dayNotes[date] = Object.fromEntries(kept);
  });
  datedEntries("hoboWeekMemos").forEach(([date, text]) => {
    if (typeof text === "string" && text.trim()) data.weekMemos[date] = text;
  });
  data.weeklyGoals = goals(read("weeklyGoals", []));
  datedEntries("dailyGoals").forEach(([date, list]) => {
    const kept = goals(list);
    if (kept.length) data.dailyGoals[date] = kept;
  });
  datedEntries("hoboThoughts").forEach(([date, entry]) => {
    if (entry?.text?.trim())
      data.thoughts[date] = { text: entry.text, open: entry.open !== false };
  });
  const oldThoughts = storage.getItem("thoughts");
  if (!storage.getItem("hoboThoughts") && oldThoughts?.trim())
    data.thoughts[isoDay(new Date())] = { text: oldThoughts, open: true };

  return toRecords(data).size ? data : null;
}

/* Adds imported data to what the account already has. Nothing in the account
   is replaced: where both have text for the same slot, both are kept.
   Merging the same import twice changes nothing. */
export function mergePlanner(current, imported) {
  const addById = (a, b) => {
    const ids = new Set(a.map((x) => x.id));
    return [...a, ...b.filter((x) => !ids.has(x.id))];
  };
  const joinText = (a, b) =>
    !a?.trim() ? b : a.includes(b) ? a : `${a}\n${b}`;
  const mergeKeys = (a, b, fn) => {
    const out = { ...a };
    Object.entries(b).forEach(([k, v]) => {
      out[k] = k in a ? fn(a[k], v) : v;
    });
    return out;
  };

  return {
    events: addById(current.events, imported.events),
    dayNotes: mergeKeys(current.dayNotes, imported.dayNotes, (a, b) =>
      mergeKeys(a, b, joinText),
    ),
    weekMemos: mergeKeys(current.weekMemos, imported.weekMemos, joinText),
    weeklyGoals: addById(current.weeklyGoals, imported.weeklyGoals),
    dailyGoals: mergeKeys(current.dailyGoals, imported.dailyGoals, addById),
    thoughts: mergeKeys(current.thoughts, imported.thoughts, (a, b) => ({
      ...a,
      text: joinText(a.text, b.text),
    })),
  };
}
