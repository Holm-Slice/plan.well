import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { isoDay } from "../components/timeGrid";
import { plannerApi } from "../api/client";
import { useAuth } from "./AuthContext";
import { fromServer, mergePlanner, readLegacy } from "./plannerData";
import { createPlannerSync } from "./plannerSync";

/* Single source of truth for everything that must stay in sync across
   Day / Week / Month / ThoughtsBar. Views edit in-memory state; plannerSync
   saves the differences to the API in the background. */

const PlannerContext = createContext(null);

/* Loads the account's data before showing the planner. A failed load must not
   fall through to an empty planner, which would look like lost data. */
export function PlannerProvider({ children }) {
  const [initial, setInitial] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    plannerApi
      .load()
      .then((res) => active && setInitial(fromServer(res)))
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, [attempt]);

  if (initial)
    return <LoadedPlanner initial={initial}>{children}</LoadedPlanner>;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-fuji-paper text-sm text-fuji-text-medium">
      {failed ? (
        <>
          <p>Couldn’t load your planner.</p>
          <button
            type="button"
            onClick={() => {
              setFailed(false);
              setAttempt((n) => n + 1);
            }}
            className="rounded bg-fuji-sunset-orange px-3 py-2 font-medium text-white hover:opacity-90"
          >
            Try again
          </button>
        </>
      ) : (
        "Loading…"
      )}
    </div>
  );
}

function LoadedPlanner({ initial, children }) {
  const { user, setBeforeLogout } = useAuth();
  const [data, setData] = useState(initial);
  const [saveStatus, setSaveStatus] = useState("saved");
  const syncRef = useRef(null);

  useEffect(() => {
    const sync = createPlannerSync({
      initial,
      request: plannerApi.request,
      onStatus: setSaveStatus,
    });
    syncRef.current = sync;

    const onHide = () => {
      if (document.visibilityState === "hidden" && sync.hasUnsaved())
        sync.flush();
    };
    const onOnline = () => sync.hasUnsaved() && sync.flush();
    const onBeforeUnload = (e) => {
      if (sync.hasUnsaved()) {
        sync.flush();
        e.preventDefault();
      }
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("online", onOnline);
    window.addEventListener("beforeunload", onBeforeUnload);
    setBeforeLogout(async () => {
      while (sync.hasUnsaved()) {
        if (!(await sync.flush()))
          return window.confirm(
            "Some changes haven’t been saved. Log out and lose them?",
          );
      }
      return true;
    });
    return () => {
      sync.stop();
      setBeforeLogout(null);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, [initial, setBeforeLogout]);

  useEffect(() => {
    syncRef.current.update(data);
  }, [data]);

  /* update one slice: value or (previous) => next */
  const setSlice = useCallback(
    (key, next) =>
      setData((d) => ({
        ...d,
        [key]: typeof next === "function" ? next(d[key]) : next,
      })),
    [],
  );

  const setEvents = useCallback((next) => setSlice("events", next), [setSlice]);
  const setDayNote = (dayIso, hour, value) =>
    setSlice("dayNotes", (p) => ({
      ...p,
      [dayIso]: { ...p[dayIso], [hour]: value },
    }));
  const setWeekMemo = (dayIso, value) =>
    setSlice("weekMemos", (p) => ({ ...p, [dayIso]: value }));

  const goalsApi = (tasks, update) => ({
    tasks,
    add: () => {
      const goal = { id: crypto.randomUUID(), text: "", completed: false };
      update((l) => [...l, goal]);
    },
    toggle: (i) =>
      update((l) =>
        l.map((t, idx) => (idx === i ? { ...t, completed: !t.completed } : t)),
      ),
    edit: (i, text) =>
      update((l) => l.map((t, idx) => (idx === i ? { ...t, text } : t))),
    remove: (i) => update((l) => l.filter((_, idx) => idx !== i)),
  });
  const dailyGoalsFor = (date) => {
    const day = isoDay(date);
    return goalsApi(data.dailyGoals[day] || [], (fn) =>
      setSlice("dailyGoals", (p) => ({ ...p, [day]: fn(p[day] || []) })),
    );
  };

  const thoughtsFor = (date) => {
    const day = isoDay(date);
    const blank = { text: "", open: true };
    const patch = (change) =>
      setSlice("thoughts", (p) => ({
        ...p,
        [day]: { ...(p[day] || blank), ...change },
      }));
    return {
      ...(data.thoughts[day] || blank),
      setText: (text) => patch({ text }),
      setOpen: (open) => patch({ open }),
    };
  };

  const value = {
    events: data.events,
    setEvents,
    dayNotes: data.dayNotes,
    setDayNote,
    weekMemos: data.weekMemos,
    setWeekMemo,
    weeklyGoals: goalsApi(data.weeklyGoals, (fn) =>
      setSlice("weeklyGoals", fn),
    ),
    dailyGoalsFor,
    thoughtsByDate: data.thoughts,
    thoughtsFor,
    saveStatus,
  };

  return (
    <PlannerContext.Provider value={value}>
      {children}
      <ImportPrompt
        userId={user.id}
        saveStatus={saveStatus}
        onImport={(legacy) => setData((d) => mergePlanner(d, legacy))}
      />
    </PlannerContext.Provider>
  );
}

const IMPORT_DONE = "plannerImportDone";

/* Offers to copy planner data saved in this browser before accounts existed.
   It asks first because the browser may be shared between accounts. The
   original keys are left alone. */
function ImportPrompt({ userId, saveStatus, onImport }) {
  const draftKey = `plannerImportDraft:${userId}`;
  const declinedKey = `plannerImportDeclined:${userId}`;
  const [legacy, setLegacy] = useState(() => {
    if (localStorage.getItem(IMPORT_DONE) || localStorage.getItem(declinedKey))
      return null;
    // An interrupted import is resumed with the same ids, so no duplicates.
    const draft = localStorage.getItem(draftKey);
    return draft ? JSON.parse(draft) : readLegacy(localStorage);
  });
  const [stage, setStage] = useState("ask"); // ask | merged | uploading

  /* finished only once the server has everything */
  useEffect(() => {
    if (stage === "merged" && saveStatus !== "saved") setStage("uploading");
    if (stage === "uploading" && saveStatus === "saved") {
      localStorage.setItem(IMPORT_DONE, userId);
      localStorage.removeItem(draftKey);
      setLegacy(null);
    }
  }, [stage, saveStatus, userId, draftKey]);

  if (!legacy || stage !== "ask") return null;

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/30 px-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="import-title"
        className="w-full max-w-sm rounded-xl border border-fuji-border bg-fuji-content-bg p-6 shadow-lg"
      >
        <h2 id="import-title" className="mb-2 text-lg font-semibold">
          Import your existing planner?
        </h2>
        <p className="mb-5 text-sm text-fuji-text-medium">
          This browser has planner entries from before you had an account. If
          they’re yours, you can add them to this account.
        </p>
        <div className="flex justify-end gap-3 text-sm">
          <button
            type="button"
            onClick={() => {
              localStorage.setItem(declinedKey, "1");
              setLegacy(null);
            }}
            className="px-3 py-2 text-fuji-text-medium hover:underline"
          >
            Don’t import
          </button>
          <button
            type="button"
            onClick={() => {
              localStorage.setItem(draftKey, JSON.stringify(legacy));
              setStage("merged");
              onImport(legacy);
            }}
            className="rounded bg-fuji-sunset-orange px-3 py-2 font-medium text-white hover:opacity-90"
          >
            Import
          </button>
        </div>
      </div>
    </div>
  );
}

export function usePlanner() {
  const ctx = useContext(PlannerContext);
  if (!ctx) throw new Error("usePlanner must be used within a PlannerProvider");
  return ctx;
}
