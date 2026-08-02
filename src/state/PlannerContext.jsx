import React, { createContext, useContext, useEffect, useState } from "react";
import { isoDay } from "../components/timeGrid";

/* Single source of truth for everything that must stay in sync across
   Day / Week / Month / ThoughtsBar. Each slice owns one localStorage key —
   swapping this provider's persistence for API calls (Phase 2) touches only
   this file, not the view components. */

const PlannerContext = createContext(null);

function useStoredState(key, fallback) {
  const [value, setValue] = useState(() => {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw);
    return typeof fallback === "function" ? fallback() : fallback;
  });
  useEffect(() => localStorage.setItem(key, JSON.stringify(value)), [
    key,
    value,
  ]);
  return [value, setValue];
}

export function PlannerProvider({ children }) {
  /* ——— unified scheduled events shared by day / week / month ——— */
  const [events, setEvents] = useStoredState("hoboEvents", () => {
    const legacy = [
      ...JSON.parse(localStorage.getItem("hoboMonthEvents") || "[]"),
      ...JSON.parse(localStorage.getItem("hoboWeekEvents") || "[]"),
    ];
    const byId = new Map();
    legacy.forEach((e) =>
      byId.set(e.id, { startTime: "09:00", endTime: "10:00", ...e }),
    );
    return [...byId.values()];
  });

  /* ——— per-day, per-hour notes (Day view writing column) ——— */
  const [dayNotes, setDayNotes] = useStoredState("hoboDayNotes", {});
  const setDayNote = (dayIso, hour, value) =>
    setDayNotes((p) => ({
      ...p,
      [dayIso]: {
        ...(typeof p[dayIso] === "object" ? p[dayIso] : {}),
        [hour]: value,
      },
    }));

  /* ——— per-day all-day memo (Week view memo row) ——— */
  const [weekMemos, setWeekMemos] = useStoredState("hoboWeekMemos", {});
  const setWeekMemo = (dayIso, value) =>
    setWeekMemos((p) => ({ ...p, [dayIso]: value }));

  /* ——— weekly goals checklist ——— */
  const [weeklyGoals, setWeeklyGoals] = useStoredState("weeklyGoals", []);
  const weeklyGoalsApi = {
    tasks: weeklyGoals,
    add: () => setWeeklyGoals((p) => [...p, { text: "", completed: false }]),
    toggle: (i) =>
      setWeeklyGoals((p) =>
        p.map((t, idx) =>
          idx === i ? { ...t, completed: !t.completed } : t,
        ),
      ),
    edit: (i, txt) =>
      setWeeklyGoals((p) =>
        p.map((t, idx) => (idx === i ? { ...t, text: txt } : t)),
      ),
    remove: (i) => setWeeklyGoals((p) => p.filter((_, idx) => idx !== i)),
  };

  /* ——— daily goals checklist, keyed per calendar day ——— */
  const [dailyGoalsAll, setDailyGoalsAll] = useStoredState("dailyGoals", {});
  const dailyGoalsFor = (date) => {
    const dayKey = isoDay(date);
    const list = dailyGoalsAll[dayKey] || [];
    const setDay = (fn) =>
      setDailyGoalsAll((p) => ({ ...p, [dayKey]: fn(p[dayKey] || []) }));
    return {
      tasks: list,
      add: () => setDay((l) => [...l, { text: "", completed: false }]),
      toggle: (i) =>
        setDay((l) =>
          l.map((t, idx) =>
            idx === i ? { ...t, completed: !t.completed } : t,
          ),
        ),
      edit: (i, txt) =>
        setDay((l) => l.map((t, idx) => (idx === i ? { ...t, text: txt } : t))),
      remove: (i) => setDay((l) => l.filter((_, idx) => idx !== i)),
    };
  };

  /* ——— reflections footer, one entry per calendar day ——— */
  const [thoughtsByDate, setThoughtsByDate] = useStoredState(
    "hoboThoughts",
    () => {
      // one-time migration: fold the old single ongoing blob into today's entry
      const legacyText = localStorage.getItem("thoughts");
      if (!legacyText) return {};
      const legacyOpen = localStorage.getItem("thoughtsOpen") !== "false";
      return { [isoDay(new Date())]: { text: legacyText, open: legacyOpen } };
    },
  );
  const thoughtsFor = (date) => {
    const dayKey = isoDay(date);
    const entry = thoughtsByDate[dayKey] || { text: "", open: true };
    const setEntry = (fn) =>
      setThoughtsByDate((p) => ({
        ...p,
        [dayKey]: fn(p[dayKey] || { text: "", open: true }),
      }));
    return {
      text: entry.text,
      open: entry.open,
      setText: (text) => setEntry((e) => ({ ...e, text })),
      setOpen: (open) => setEntry((e) => ({ ...e, open })),
    };
  };

  const value = {
    events,
    setEvents,
    dayNotes,
    setDayNote,
    weekMemos,
    setWeekMemo,
    weeklyGoals: weeklyGoalsApi,
    dailyGoalsFor,
    thoughtsByDate,
    thoughtsFor,
  };

  return (
    <PlannerContext.Provider value={value}>
      {children}
    </PlannerContext.Provider>
  );
}

export function usePlanner() {
  const ctx = useContext(PlannerContext);
  if (!ctx) throw new Error("usePlanner must be used within a PlannerProvider");
  return ctx;
}
