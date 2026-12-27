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
  parseISO,
  addDaysISO,
  toMin,
  toTime,
  clampMin,
  floorSnapMin,
  fmtTime,
  layoutDay,
} from "./timeGrid";
import EventNotes from "./EventNotes";
import { usePlanner } from "../state/PlannerContext";

const DAY_NAMES = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];

/* Monday-based start of the week containing `date` */
function startOfWeek(date) {
  const d = new Date(date);
  const offset = (d.getDay() + 6) % 7; // Monday = 0
  d.setDate(d.getDate() - offset);
  d.setHours(0, 0, 0, 0);
  return d;
}

export default function WeekView({ date = new Date(), events, setEvents }) {
  const monday = startOfWeek(date);
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return d;
  });
  const dayIsos = days.map(isoDay);
  const todayStr = new Date().toDateString();

  /* persisted all-day memos (events are lifted to the shared store) */
  const { weekMemos: memos, setWeekMemo } = usePlanner();
  const setMemo = (d, v) => setWeekMemo(isoDay(d), v);

  const [draft, setDraft] = useState(null); // event editor modal
  const [drag, setDrag] = useState(null); // transient drag state
  const [hover, setHover] = useState(null); // { day, min } slot under cursor

  const areaRef = useRef(null);
  const dragRef = useRef(null);
  const eventsRef = useRef(events);
  // Update the ref synchronously so the mouseup finalizer always sees the
  // latest drag even on an instantaneous click (down+up before React commits).
  const setDragNow = (next) => {
    dragRef.current = next;
    setDrag(next);
  };
  useEffect(() => {
    eventsRef.current = events;
  }, [events]);

  /* ——— pointer → (day index, minute) ——— */
  const hitTest = (clientX, clientY) => {
    const r = areaRef.current?.getBoundingClientRect();
    if (!r) return null;
    const col = Math.max(
      0,
      Math.min(6, Math.floor((clientX - r.left) / (r.width / 7))),
    );
    const frac = (clientY - r.top) / r.height;
    const rawMin = DAY_START_MIN + frac * RANGE_MIN;
    const min = clampMin(floorSnapMin(rawMin));
    const hour = Math.max(
      HOURS[0],
      Math.min(HOURS[HOURS.length - 1], Math.floor(rawMin / 60)),
    );
    return { day: col, min, hour };
  };

  /* the latest slot a new event may start in (keeps it inside the day) */
  const lastStart = DAY_END_MIN - SNAP;

  /* ——— begin a fresh create drag from empty grid space ——— */
  const beginCreate = (e) => {
    if (e.button !== 0) return;
    const hit = hitTest(e.clientX, e.clientY);
    if (!hit) return;
    const anchor = Math.min(hit.min, lastStart);
    setDragNow({
      type: "create",
      anchorDay: hit.day,
      anchorMin: anchor,
      curDay: hit.day,
      curMin: anchor,
    });
  };

  /* ——— begin move / resize from an existing block ——— */
  const beginBarDrag = (ev, dayIndex, e) => {
    e.stopPropagation();
    if (e.button !== 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const EDGE = 7;
    const hit = hitTest(e.clientX, e.clientY);
    if (e.clientY - rect.top <= EDGE) {
      setDragNow({
        type: "resize-t",
        eventId: ev.id,
        origStartMin: toMin(ev.startTime),
        origEndMin: toMin(ev.endTime),
      });
    } else if (rect.bottom - e.clientY <= EDGE) {
      setDragNow({
        type: "resize-b",
        eventId: ev.id,
        origStartMin: toMin(ev.startTime),
        origEndMin: toMin(ev.endTime),
      });
    } else {
      setDragNow({
        type: "move",
        eventId: ev.id,
        grabDay: dayIndex,
        grabMin: hit ? hit.min : toMin(ev.startTime),
        origStart: ev.start,
        origEnd: ev.end,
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
    const { day, min } = hit;

    if (d.type === "create") {
      if (d.curDay !== day || d.curMin !== min)
        setDragNow({ ...d, curDay: day, curMin: min });
      return;
    }

    if (d.type === "move") {
      const dayDelta = day - d.grabDay;
      let ns = d.origStartMin + (min - d.grabMin);
      let ne = d.origEndMin + (min - d.grabMin);
      const dur = d.origEndMin - d.origStartMin;
      if (ns < DAY_START_MIN) {
        ns = DAY_START_MIN;
        ne = ns + dur;
      }
      if (ne > DAY_END_MIN) {
        ne = DAY_END_MIN;
        ns = ne - dur;
      }
      const start = addDaysISO(d.origStart, dayDelta);
      const end = addDaysISO(d.origEnd, dayDelta);
      setEvents((p) =>
        p.map((e) =>
          e.id === d.eventId
            ? { ...e, start, end, startTime: toTime(ns), endTime: toTime(ne) }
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

  /* window move hit-test (blocks swallow cell hover, so resolve manually) */
  useEffect(() => {
    if (!drag) return;
    const onMove = (e) => {
      const hit = hitTest(e.clientX, e.clientY);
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
        const d1 = Math.min(d.anchorDay, d.curDay);
        const d2 = Math.max(d.anchorDay, d.curDay);
        let m1 = Math.min(d.anchorMin, d.curMin);
        let m2 = Math.max(d.anchorMin, d.curMin);
        if (m2 - m1 < SNAP) m2 = clampMin(m1 + SNAP); // a click → one 15-min slot
        setDraft({
          title: "",
          start: dayIsos[d1],
          end: dayIsos[d2],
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
  }, [dayIsos.join()]);

  /* ——— editor modal helpers ——— */
  const closeDraft = () => setDraft(null);
  const saveDraft = () => {
    if (!draft) return;
    let { start, end, startTime, endTime } = draft;
    if (parseISO(end) < parseISO(start)) end = start;
    if (toMin(endTime) <= toMin(startTime))
      endTime = toTime(clampMin(toMin(startTime) + 60));
    const title = draft.title.trim() || "Untitled";
    if (draft.isNew) {
      setEvents((p) => [
        ...p,
        {
          id: crypto.randomUUID(),
          title,
          start,
          end,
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
                start,
                end,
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
          const d1 = Math.min(drag.anchorDay, drag.curDay);
          const d2 = Math.max(drag.anchorDay, drag.curDay);
          let m1 = Math.min(drag.anchorMin, drag.curMin);
          let m2 = Math.max(drag.anchorMin, drag.curMin);
          if (m2 - m1 < SNAP) m2 = clampMin(m1 + SNAP);
          return { d1, d2, m1, m2 };
        })()
      : null;

  const cols = "grid-cols-[3rem_repeat(7,minmax(0,1fr))]";
  const topPct = (min) => ((min - DAY_START_MIN) / RANGE_MIN) * 100;
  const heightPct = (a, b) => ((b - a) / RANGE_MIN) * 100;

  return (
    <div className="hobo-grid min-h-full select-none pb-6">
      {/* sticky week header: date range + day columns */}
      <div className="sticky top-0 z-30 bg-fuji-content-bg">
        <div className="px-3 py-1 text-center">
          <span className="text-sm font-semibold tracking-wide text-fuji-text-dark">
            {monday.toLocaleDateString(undefined, {
              month: "long",
              day: "numeric",
            })}{" "}
            –{" "}
            {days[6].toLocaleDateString(undefined, {
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
          </span>
        </div>

        <div className={`grid ${cols} border-b border-fuji-border`}>
          <div className="border-r border-fuji-border" />
          {days.map((d, i) => {
            const today = d.toDateString() === todayStr;
            return (
              <div
                key={i}
                className={`border-r border-fuji-border px-1 py-1 text-center ${
                  today ? "bg-fuji-sunset-orange/10" : ""
                }`}
              >
                <div className="text-[10px] font-semibold tracking-widest text-fuji-text-medium">
                  {DAY_NAMES[i]}
                </div>
                <div
                  className={`text-base leading-tight tabular-nums ${
                    today
                      ? "font-bold text-fuji-sunset-orange"
                      : "text-fuji-text-dark"
                  }`}
                >
                  {d.getDate()}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* all-day memo row */}
      <div
        className={`grid ${cols} border-b border-fuji-border bg-fuji-content-bg/40`}
      >
        <div className="flex items-center justify-center border-r border-fuji-border text-[9px] uppercase tracking-wider text-fuji-text-light">
          memo
        </div>
        {days.map((d, i) => (
          <div key={i} className="border-r border-fuji-border p-1">
            <textarea
              rows={2}
              value={memos[isoDay(d)] || ""}
              maxLength={5000}
              onChange={(e) => setMemo(d, e.target.value)}
              placeholder="…"
              className="hobo-write"
            />
          </div>
        ))}
      </div>

      {/* timetable: time gutter + interactive day area */}
      <div className="mb-[10px] grid grid-cols-[3rem_1fr]">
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
            const hit = hitTest(e.clientX, e.clientY);
            if (hit)
              setHover({ day: hit.day, min: Math.min(hit.min, lastStart) });
          }}
          onMouseLeave={() => setHover(null)}
          className="relative"
          style={{ height: `${ROWS * HOUR_REM}rem` }}
        >
          {/* background grid lines */}
          <div className="pointer-events-none absolute inset-0 grid grid-cols-7">
            {days.map((d, di) => {
              const today = d.toDateString() === todayStr;
              return (
                <div
                  key={di}
                  className={`border-r border-fuji-border ${
                    today ? "bg-fuji-sunset-orange/5" : ""
                  }`}
                >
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
              );
            })}
          </div>

          {/* event blocks + ghost overlay */}
          <div className="pointer-events-none absolute inset-0 grid grid-cols-7">
            {days.map((d, di) => {
              const segs = layoutDay(events, dayIsos[di]);
              return (
                <div key={di} className="pointer-events-none relative">
                  {/* hover hint */}
                  {hover && hover.day === di && !drag && !draft && (
                    <div
                      className="absolute left-0.5 right-0.5 flex items-center justify-center rounded-md border border-dashed border-fuji-sunset-orange/40 bg-fuji-sunset-orange/5 text-[10px] font-medium text-fuji-sunset-orange/80"
                      style={{
                        top: `${topPct(hover.min)}%`,
                        height: `${heightPct(hover.min, hover.min + SNAP)}%`,
                      }}
                    >
                      click to add
                    </div>
                  )}

                  {/* ghost */}
                  {ghost && di >= ghost.d1 && di <= ghost.d2 && (
                    <div
                      className="absolute left-0.5 right-0.5 rounded-md border-2 border-dashed border-fuji-sunset-orange/60 bg-fuji-sunset-orange/15"
                      style={{
                        top: `${topPct(ghost.m1)}%`,
                        height: `${heightPct(ghost.m1, ghost.m2)}%`,
                      }}
                    />
                  )}

                  {/* blocks */}
                  {segs.map((seg) => {
                    const w = 100 / seg.lanes;
                    const short = seg.e2 - seg.s < 45;
                    return (
                      <div
                        key={seg.ev.id}
                        onMouseDown={(e) => beginBarDrag(seg.ev, di, e)}
                        title={`${fmtTime(seg.ev.startTime)} – ${fmtTime(
                          seg.ev.endTime,
                        )}  ${seg.ev.title}`}
                        className="group pointer-events-auto absolute cursor-grab overflow-hidden rounded-md px-1.5 py-0.5 text-[11px] leading-tight text-white shadow-sm active:cursor-grabbing"
                        style={{
                          top: `${topPct(seg.s)}%`,
                          height: `${heightPct(seg.s, seg.e2)}%`,
                          left: `calc(${seg.lane * w}% + 2px)`,
                          width: `calc(${w}% - 4px)`,
                          backgroundColor: seg.ev.color,
                        }}
                      >
                        {/* top / bottom resize grips */}
                        <div className="absolute inset-x-0 top-0 h-1.5 opacity-0 transition-opacity group-hover:bg-white/40 group-hover:opacity-100" />
                        <div className="absolute inset-x-0 bottom-0 h-1.5 opacity-0 transition-opacity group-hover:bg-white/40 group-hover:opacity-100" />
                        {short ? (
                          <div className="pointer-events-none truncate font-medium">
                            {fmtTime(seg.ev.startTime)} {seg.ev.title}
                          </div>
                        ) : (
                          <div className="pointer-events-none">
                            <div className="truncate font-medium">
                              {seg.ev.title}
                            </div>
                            <div className="truncate text-[10px] text-white/85">
                              {fmtTime(seg.ev.startTime)} –{" "}
                              {fmtTime(seg.ev.endTime)}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* event editor */}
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
              className="mb-4 w-full border-b-2 border-fuji-border bg-transparent pb-1 text-lg text-fuji-text-dark focus:border-fuji-sunset-orange focus:outline-none"
            />

            <div className="mb-2 flex items-center gap-2 text-sm">
              <label className="w-12 shrink-0 text-fuji-text-medium">
                Start
              </label>
              <input
                type="date"
                value={draft.start}
                onChange={(e) => setDraft({ ...draft, start: e.target.value })}
                className="flex-1 rounded border border-fuji-border bg-white px-2 py-1 text-fuji-text-dark"
              />
            </div>
            <div className="mb-1 flex items-center gap-2 text-sm">
              <label className="w-12 shrink-0 text-fuji-text-medium">End</label>
              <input
                type="date"
                value={draft.end}
                min={draft.start}
                onChange={(e) => setDraft({ ...draft, end: e.target.value })}
                className="flex-1 rounded border border-fuji-border bg-white px-2 py-1 text-fuji-text-dark"
              />
            </div>
            <p className="mb-4 pl-14 text-[11px] text-fuji-text-light">
              {fmtTime(draft.startTime)} – {fmtTime(draft.endTime)} · drag on
              the grid to adjust the time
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
