import React, { useEffect, useRef, useState } from "react";
import {
  HOURS,
  HOUR_REM,
  ROWS,
  DAY_START_MIN,
  DAY_END_MIN,
  RANGE_MIN,
  SNAP,
  COLORS,
  pad,
  isoDay,
  toMin,
  toTime,
  clampMin,
  floorSnapMin,
  fmtTime,
  layoutDay,
} from "./timeGrid";
import EventNotes from "./EventNotes";
import { usePlanner } from "../state/PlannerContext";

export default function DayView({ date = new Date(), events, setEvents }) {
  const dayIso = isoDay(date);
  const isToday = date.toDateString() === new Date().toDateString();

  /* per-day notes — one writing space per hour, shown in the 1/3 column */
  const { dayNotes: allDayNotes, setDayNote } = usePlanner();
  const dayNotes =
    allDayNotes[dayIso] && typeof allDayNotes[dayIso] === "object"
      ? allDayNotes[dayIso]
      : {};
  const setNote = (h, v) => setDayNote(dayIso, h, v);

  const [draft, setDraft] = useState(null); // event editor modal
  const [drag, setDrag] = useState(null); // transient drag state
  const [hoverMin, setHoverMin] = useState(null); // slot under the cursor

  const areaRef = useRef(null);
  const dragRef = useRef(null);
  const eventsRef = useRef(events);
  // Keep the ref in sync synchronously so an instantaneous click (mousedown +
  // mouseup before React commits) is still seen by the finalizer.
  const setDragNow = (next) => {
    dragRef.current = next;
    setDrag(next);
  };
  useEffect(() => {
    eventsRef.current = events;
  }, [events]);

  /* ——— pointer → minute / hour within the single day column ——— */
  const hitTest = (clientY) => {
    const r = areaRef.current?.getBoundingClientRect();
    if (!r) return null;
    const frac = (clientY - r.top) / r.height;
    const rawMin = DAY_START_MIN + frac * RANGE_MIN;
    const min = clampMin(floorSnapMin(rawMin));
    const hour = Math.max(
      HOURS[0],
      Math.min(HOURS[HOURS.length - 1], Math.floor(rawMin / 60)),
    );
    return { min, hour };
  };

  /* the latest slot a new event may start in (keeps it inside the day) */
  const lastStart = DAY_END_MIN - SNAP;

  /* ——— start a fresh create-drag from empty grid space ——— */
  const beginCreate = (e) => {
    if (e.button !== 0) return;
    const hit = hitTest(e.clientY);
    if (!hit) return;
    const anchor = Math.min(hit.min, lastStart);
    setDragNow({ type: "create", anchorMin: anchor, curMin: anchor });
  };

  /* ——— start move / resize from an existing block ——— */
  const beginBarDrag = (ev, e) => {
    e.stopPropagation();
    if (e.button !== 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const EDGE = 7;
    const hit = hitTest(e.clientY);
    if (e.clientY - rect.top <= EDGE) {
      setDragNow({
        type: "resize-t",
        eventId: ev.id,
        origEndMin: toMin(ev.endTime),
      });
    } else if (rect.bottom - e.clientY <= EDGE) {
      setDragNow({
        type: "resize-b",
        eventId: ev.id,
        origStartMin: toMin(ev.startTime),
      });
    } else {
      setDragNow({
        type: "move",
        eventId: ev.id,
        grabMin: hit ? hit.min : toMin(ev.startTime),
        origStartMin: toMin(ev.startTime),
        origEndMin: toMin(ev.endTime),
        moved: false,
      });
    }
  };

  /* ——— live update while dragging ——— */
  const onHover = (hit) => {
    const d = dragRef.current;
    if (!d) return;
    const { min } = hit;

    if (d.type === "create") {
      if (d.curMin !== min) setDragNow({ ...d, curMin: min });
      return;
    }

    if (d.type === "move") {
      const delta = min - d.grabMin;
      let ns = d.origStartMin + delta;
      let ne = d.origEndMin + delta;
      const dur = d.origEndMin - d.origStartMin;
      if (ns < DAY_START_MIN) {
        ns = DAY_START_MIN;
        ne = ns + dur;
      }
      if (ne > DAY_END_MIN) {
        ne = DAY_END_MIN;
        ns = ne - dur;
      }
      setEvents((p) =>
        p.map((e) =>
          e.id === d.eventId
            ? { ...e, startTime: toTime(ns), endTime: toTime(ne) }
            : e,
        ),
      );
      if (!d.moved) setDragNow({ ...d, moved: true });
      return;
    }

    if (d.type === "resize-t") {
      const ns = Math.min(min, d.origEndMin - SNAP);
      setEvents((p) =>
        p.map((e) =>
          e.id === d.eventId ? { ...e, startTime: toTime(ns) } : e,
        ),
      );
      return;
    }

    if (d.type === "resize-b") {
      const ne = Math.max(min, d.origStartMin + SNAP);
      setEvents((p) =>
        p.map((e) => (e.id === d.eventId ? { ...e, endTime: toTime(ne) } : e)),
      );
      return;
    }
  };

  /* window-level move hit-test (blocks swallow hover, so resolve manually) */
  useEffect(() => {
    if (!drag) return;
    const onMove = (e) => {
      const hit = hitTest(e.clientY);
      if (hit) onHover(hit);
    };
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drag]);

  /* finalize on release */
  useEffect(() => {
    const onUp = () => {
      const d = dragRef.current;
      setDragNow(null);
      if (!d) return;
      if (d.type === "create") {
        let m1 = Math.min(d.anchorMin, d.curMin);
        let m2 = Math.max(d.anchorMin, d.curMin);
        if (m2 - m1 < SNAP) m2 = clampMin(m1 + SNAP); // a click → one 15-min slot
        setDraft({
          title: "",
          start: dayIso,
          end: dayIso,
          startTime: toTime(m1),
          endTime: toTime(m2),
          color: COLORS[0].bg,
          notes: [],
          isNew: true,
        });
      } else if (d.type === "move" && !d.moved) {
        const ev = eventsRef.current.find((e) => e.id === d.eventId);
        if (ev) setDraft({ ...ev, isNew: false });
      }
    };
    window.addEventListener("mouseup", onUp);
    return () => window.removeEventListener("mouseup", onUp);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dayIso]);

  /* ——— editor modal helpers ——— */
  const closeDraft = () => setDraft(null);
  const saveDraft = () => {
    if (!draft) return;
    let { startTime, endTime } = draft;
    if (toMin(endTime) <= toMin(startTime))
      endTime = toTime(clampMin(toMin(startTime) + 60));
    const title = draft.title.trim() || "Untitled";
    if (draft.isNew) {
      setEvents((p) => [
        ...p,
        {
          id: crypto.randomUUID(),
          title,
          start: draft.start,
          end: draft.end,
          startTime,
          endTime,
          color: draft.color,
          notes: draft.notes || [],
        },
      ]);
    } else {
      setEvents((p) =>
        p.map((e) =>
          e.id === draft.id
            ? {
                ...e,
                title,
                startTime,
                endTime,
                color: draft.color,
                notes: draft.notes || [],
              }
            : e,
        ),
      );
    }
    closeDraft();
  };
  const deleteDraft = () => {
    if (draft && !draft.isNew)
      setEvents((p) => p.filter((e) => e.id !== draft.id));
    closeDraft();
  };

  /* create ghost */
  const ghost =
    drag?.type === "create"
      ? (() => {
          let m1 = Math.min(drag.anchorMin, drag.curMin);
          let m2 = Math.max(drag.anchorMin, drag.curMin);
          if (m2 - m1 < SNAP) m2 = clampMin(m1 + SNAP);
          return { m1, m2 };
        })()
      : null;

  const topPct = (min) => ((min - DAY_START_MIN) / RANGE_MIN) * 100;
  const heightPct = (a, b) => ((b - a) / RANGE_MIN) * 100;
  const segs = layoutDay(events, dayIso);

  return (
    <div className="hobo-grid min-h-full select-none pb-6">
      {/* sticky date banner */}
      <div className="sticky top-0 z-30 flex items-end justify-between border-b border-fuji-border bg-fuji-content-bg px-4 py-2">
        <div>
          <div className="text-2xl font-bold leading-none text-fuji-text-dark tabular-nums">
            {date.getDate()}
          </div>
          <div className="mt-1 text-[11px] uppercase tracking-[0.2em] text-fuji-text-medium">
            {date.toLocaleDateString(undefined, { weekday: "long" })}
          </div>
        </div>
        <div className="text-right text-xs text-fuji-text-medium">
          {date.toLocaleDateString(undefined, {
            month: "long",
            year: "numeric",
          })}
        </div>
      </div>

      {/* timetable: gutter + schedule (2/3) + notes (1/3) aligned to hours */}
      <div className="grid grid-cols-[3rem_2fr_1fr]">
        {/* hour gutter */}
        <div className="border-r border-fuji-border">
          {HOURS.map((h) => (
            <div
              key={h}
              style={{ height: `${HOUR_REM}rem` }}
              className="flex items-start justify-end pr-1.5 pt-0.5 text-[10px] tabular-nums text-fuji-text-medium"
            >
              {pad(h)}:00
            </div>
          ))}
        </div>

        {/* day area */}
        <div
          ref={areaRef}
          onMouseDown={beginCreate}
          onMouseMove={(e) => {
            if (dragRef.current) return;
            const hit = hitTest(e.clientY);
            if (hit) setHoverMin(Math.min(hit.min, lastStart));
          }}
          onMouseLeave={() => setHoverMin(null)}
          className={`relative border-r border-fuji-border ${
            isToday ? "bg-fuji-sunset-orange/5" : ""
          }`}
          style={{ height: `${ROWS * HOUR_REM}rem` }}
        >
          {/* background grid lines */}
          <div className="pointer-events-none absolute inset-0">
            {HOURS.map((h) => (
              <div
                key={h}
                style={{ height: `${HOUR_REM}rem` }}
                className="hobo-rule border-b border-dotted"
              >
                {[0, 1, 2].map((q) => (
                  <div
                    key={q}
                    style={{ height: `${HOUR_REM / 4}rem` }}
                    className="border-b border-dotted border-fuji-border/40"
                  />
                ))}
              </div>
            ))}
          </div>

          {/* hover hint */}
          {hoverMin != null && !drag && !draft && (
            <div
              className="pointer-events-none absolute left-1 right-1 flex items-center rounded-md border border-dashed border-fuji-sunset-orange/40 bg-fuji-sunset-orange/5 px-2 text-[11px] font-medium text-fuji-sunset-orange/80"
              style={{
                top: `${topPct(hoverMin)}%`,
                height: `${heightPct(hoverMin, hoverMin + SNAP)}%`,
              }}
            >
              click to add
            </div>
          )}

          {/* ghost */}
          {ghost && (
            <div
              className="pointer-events-none absolute left-1 right-1 rounded-md border-2 border-dashed border-fuji-sunset-orange/60 bg-fuji-sunset-orange/15"
              style={{
                top: `${topPct(ghost.m1)}%`,
                height: `${heightPct(ghost.m1, ghost.m2)}%`,
              }}
            />
          )}

          {/* event blocks */}
          {segs.map((seg) => {
            const w = 100 / seg.lanes;
            const short = seg.e2 - seg.s < 45;
            return (
              <div
                key={seg.ev.id}
                onMouseDown={(e) => beginBarDrag(seg.ev, e)}
                title={`${fmtTime(seg.ev.startTime)} – ${fmtTime(
                  seg.ev.endTime,
                )}  ${seg.ev.title}`}
                className="group absolute cursor-grab overflow-hidden rounded-md px-2 py-0.5 text-[12px] leading-tight text-white shadow-sm active:cursor-grabbing"
                style={{
                  top: `${topPct(seg.s)}%`,
                  height: `${heightPct(seg.s, seg.e2)}%`,
                  left: `calc(${seg.lane * w}% + 4px)`,
                  width: `calc(${w}% - 8px)`,
                  backgroundColor: seg.ev.color,
                }}
              >
                {/* resize grips */}
                <div className="absolute inset-x-0 top-0 h-1.5 opacity-0 transition-opacity group-hover:bg-white/40 group-hover:opacity-100" />
                <div className="absolute inset-x-0 bottom-0 h-1.5 opacity-0 transition-opacity group-hover:bg-white/40 group-hover:opacity-100" />
                {short ? (
                  <div className="pointer-events-none truncate font-medium">
                    {fmtTime(seg.ev.startTime)} {seg.ev.title}
                  </div>
                ) : (
                  <div className="pointer-events-none">
                    <div className="truncate font-medium">{seg.ev.title}</div>
                    <div className="truncate text-[11px] text-white/85">
                      {fmtTime(seg.ev.startTime)} – {fmtTime(seg.ev.endTime)}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* notes column — one writing space per hour, aligned to the grid */}
        <div>
          {HOURS.map((h) => (
            <div
              key={h}
              style={{ height: `${HOUR_REM}rem` }}
              className="hobo-rule border-b border-dotted"
            >
              <textarea
                value={dayNotes[h] || ""}
                maxLength={5000}
                onChange={(e) => setNote(h, e.target.value)}
                className="hobo-write h-full w-full resize-none px-2 py-1 text-[12px] leading-snug"
              />
            </div>
          ))}
        </div>
      </div>

      {/* event editor (no time pickers — the grid sets the time) */}
      {draft && (
        <div
          className="fixed inset-0 z-[10000] flex items-center justify-center bg-fuji-sky-dark/30 p-4 backdrop-blur-sm"
          onClick={closeDraft}
        >
          <div
            className="w-full max-w-sm rounded-xl border border-fuji-border bg-fuji-paper p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="mb-4 text-base font-semibold text-fuji-text-dark">
              {draft.isNew ? "New event" : "Edit event"}
            </h3>

            <input
              autoFocus
              type="text"
              value={draft.title}
              maxLength={200}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              onKeyDown={(e) => e.key === "Enter" && saveDraft()}
              placeholder="Add title"
              className="mb-3 w-full border-b-2 border-fuji-border bg-transparent pb-1 text-lg text-fuji-text-dark focus:border-fuji-sunset-orange focus:outline-none"
            />

            <p className="mb-4 text-sm text-fuji-text-medium">
              {fmtTime(draft.startTime)} – {fmtTime(draft.endTime)}
              <span className="ml-2 text-[11px] text-fuji-text-light">
                drag on the grid to adjust
              </span>
            </p>

            <div className="mb-5 flex items-center gap-2">
              <span className="w-12 shrink-0 text-sm text-fuji-text-medium">
                Color
              </span>
              <div className="flex gap-2">
                {COLORS.map((c) => (
                  <button
                    key={c.name}
                    onClick={() => setDraft({ ...draft, color: c.bg })}
                    className={`h-6 w-6 rounded-full transition ${
                      draft.color === c.bg
                        ? "ring-2 ring-fuji-text-dark ring-offset-2 ring-offset-fuji-paper"
                        : ""
                    }`}
                    style={{ backgroundColor: c.bg }}
                    aria-label={c.name}
                  />
                ))}
              </div>
            </div>

            <EventNotes
              notes={draft.notes || []}
              onChange={(notes) => setDraft({ ...draft, notes })}
            />

            <div className="flex items-center justify-between">
              {!draft.isNew ? (
                <button
                  onClick={deleteDraft}
                  className="text-sm font-medium text-fuji-pagoda-red hover:underline"
                >
                  Delete
                </button>
              ) : (
                <span />
              )}
              <div className="flex gap-2">
                <button
                  onClick={closeDraft}
                  className="rounded px-3 py-1.5 text-sm text-fuji-text-medium hover:bg-fuji-content-bg"
                >
                  Cancel
                </button>
                <button
                  onClick={saveDraft}
                  className="rounded bg-fuji-sunset-orange px-4 py-1.5 text-sm font-medium text-white hover:opacity-90"
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
