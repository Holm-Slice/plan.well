import React, { useEffect, useRef, useState } from "react";
import EventNotes from "./EventNotes";

const DAY_NAMES = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
const DAY_MS = 86400000;
const MAX_LANES = 3; // event bars shown per cell before "+N more"

const COLORS = [
  { name: "orange", bg: "#f39c12" },
  { name: "green", bg: "#27ae60" },
  { name: "blue", bg: "#3b82c4" },
  { name: "red", bg: "#e74c3c" },
  { name: "slate", bg: "#5d6d7e" },
];

const DEFAULT_START_TIME = "09:00";
const DEFAULT_END_TIME = "10:00";
const timeOf = (ev) => ev.startTime || DEFAULT_START_TIME;
const fmtTime = (t) => {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  const ap = h < 12 ? "AM" : "PM";
  const hr = h % 12 === 0 ? 12 : h % 12;
  return m === 0 ? `${hr} ${ap}` : `${hr}:${String(m).padStart(2, "0")} ${ap}`;
};

const isoDay = (d) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(
    2,
    "0",
  )}-${String(x.getDate()).padStart(2, "0")}`;
};
const parseISO = (s) => new Date(`${s}T00:00:00`);
const diffDays = (a, b) =>
  Math.round(
    (Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) -
      Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) /
      DAY_MS,
  );
const addDaysISO = (s, n) => {
  const d = parseISO(s);
  d.setDate(d.getDate() + n);
  return isoDay(d);
};

/* Build a Monday-based grid covering the month of `date`. The number of weeks
   is dynamic (5–6) so the current month fills the view; trailing days from the
   next month are limited later via a cutoff so the grid stays compact. */
function monthMatrix(date) {
  const year = date.getFullYear();
  const month = date.getMonth();
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7; // Monday = 0
  const start = new Date(year, month, 1 - offset);
  const lastOfMonth = new Date(year, month + 1, 0);
  const lastOffset = (lastOfMonth.getDay() + 6) % 7;
  const totalDays = offset + lastOfMonth.getDate() + (6 - lastOffset);
  return Array.from({ length: totalDays }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return d;
  });
}

/* Lay out events overlapping a week into non-overlapping lanes */
function layoutWeek(week, events) {
  const weekStart = week[0];
  const weekEnd = week[6];
  const segs = events
    .map((ev) => {
      const s = parseISO(ev.start);
      const e = parseISO(ev.end);
      if (diffDays(weekStart, e) < 0 || diffDays(weekStart, s) > 6) return null;
      const startCol = Math.max(0, diffDays(weekStart, s));
      const endCol = Math.min(6, diffDays(weekStart, e));
      return {
        ev,
        startCol,
        endCol,
        roundLeft: diffDays(weekStart, s) >= 0,
        roundRight: diffDays(weekEnd, e) <= 0,
      };
    })
    .filter(Boolean)
    .sort(
      (a, b) =>
        a.startCol - b.startCol ||
        timeOf(a.ev).localeCompare(timeOf(b.ev)) ||
        b.endCol - b.startCol - (a.endCol - a.startCol),
    );

  const lanes = [];
  segs.forEach((seg) => {
    let lane = 0;
    for (;;) {
      const occupied = lanes[lane];
      if (!occupied) {
        lanes[lane] = [seg];
        seg.lane = lane;
        break;
      }
      const clash = occupied.some(
        (o) => !(seg.startCol > o.endCol || seg.endCol < o.startCol),
      );
      if (!clash) {
        occupied.push(seg);
        seg.lane = lane;
        break;
      }
      lane++;
    }
  });
  return { segs, laneCount: lanes.length };
}

export default function MonthView({ date = new Date(), events, setEvents }) {
  /* month currently displayed; can be cycled back/forward independent of today */
  const [viewDate, setViewDate] = useState(
    () => new Date(date.getFullYear(), date.getMonth(), 1),
  );
  const goPrevMonth = () =>
    setViewDate((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1));
  const goNextMonth = () =>
    setViewDate((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1));
  const goToday = () => {
    const t = new Date();
    setViewDate(new Date(t.getFullYear(), t.getMonth(), 1));
  };

  const cells = monthMatrix(viewDate);
  const month = viewDate.getMonth();
  const todayStr = new Date().toDateString();
  /* only show up to 2 days of the next month so the current month stays large */
  const lastOfMonth = new Date(viewDate.getFullYear(), month + 1, 0);
  const cutoff = new Date(lastOfMonth);
  cutoff.setDate(cutoff.getDate() + 2);
  const weeks = Array.from({ length: cells.length / 7 }, (_, w) =>
    cells.slice(w * 7, w * 7 + 7),
  );

  const [draft, setDraft] = useState(null); // event editor modal
  const [dayList, setDayList] = useState(null); // "+N more" day popup (iso)
  const [drag, setDrag] = useState(null); // transient drag state

  /* live mirrors for the global mouseup handler */
  const dragRef = useRef(null);
  const eventsRef = useRef(events);
  const weekRefs = useRef([]);
  const weekDatesRef = useRef([]);
  useEffect(() => {
    dragRef.current = drag;
  }, [drag]);
  useEffect(() => {
    eventsRef.current = events;
  }, [events]);

  /* finish any drag on mouse release anywhere */
  useEffect(() => {
    const onUp = () => {
      const d = dragRef.current;
      setDrag(null);
      if (!d) return;
      if (d.type === "create") {
        const a = d.anchorIso;
        const b = d.curIso || a;
        const start = a <= b ? a : b;
        const end = a <= b ? b : a;
        setDraft({
          title: "",
          start,
          end,
          startTime: DEFAULT_START_TIME,
          endTime: DEFAULT_END_TIME,
          color: COLORS[0].bg,
          notes: [],
          isNew: true,
        });
      } else if (d.type === "move" && !d.moved) {
        const ev = eventsRef.current.find((e) => e.id === d.eventId);
        if (ev)
          setDraft({
            startTime: DEFAULT_START_TIME,
            endTime: DEFAULT_END_TIME,
            ...ev,
            isNew: false,
          });
      }
    };
    window.addEventListener("mouseup", onUp);
    return () => window.removeEventListener("mouseup", onUp);
  }, []);

  /* ——— drag handlers ——— */
  const beginCreate = (dayIso, e) => {
    if (e.button !== 0) return;
    setDrag({
      type: "create",
      anchorIso: dayIso,
      curIso: dayIso,
      moved: false,
    });
  };
  const beginMove = (ev, week, e) => {
    e.stopPropagation();
    if (e.button !== 0) return;
    const rect = e.currentTarget.closest("[data-week]").getBoundingClientRect();
    const idx = Math.min(
      6,
      Math.max(0, Math.floor((e.clientX - rect.left) / (rect.width / 7))),
    );
    const anchorIso = isoDay(week[idx]);
    setDrag({
      type: "move",
      eventId: ev.id,
      anchorIso,
      origStart: ev.start,
      origEnd: ev.end,
      curIso: anchorIso,
      moved: false,
    });
  };
  const beginResize = (ev, side, e) => {
    e.stopPropagation();
    if (e.button !== 0) return;
    setDrag({
      type: side === "l" ? "resize-l" : "resize-r",
      eventId: ev.id,
      origStart: ev.start,
      origEnd: ev.end,
      curIso: side === "l" ? ev.start : ev.end,
      moved: false,
    });
  };

  /* Single entry point for a bar mousedown: resize when grabbing within 8px of
     a rounded edge, otherwise move. */
  const beginBarDrag = (seg, week, e) => {
    e.stopPropagation();
    if (e.button !== 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const EDGE = 8;
    if (seg.roundLeft && e.clientX - rect.left <= EDGE)
      return beginResize(seg.ev, "l", e);
    if (seg.roundRight && rect.right - e.clientX <= EDGE)
      return beginResize(seg.ev, "r", e);
    return beginMove(seg.ev, week, e);
  };

  const onCellEnter = (cellIso) => {
    const d = dragRef.current;
    if (!d || d.curIso === cellIso) return;
    if (d.type === "create") {
      setDrag({ ...d, curIso: cellIso, moved: true });
    } else if (d.type === "move") {
      const delta = diffDays(parseISO(d.anchorIso), parseISO(cellIso));
      setEvents((p) =>
        p.map((e) =>
          e.id === d.eventId
            ? {
                ...e,
                start: addDaysISO(d.origStart, delta),
                end: addDaysISO(d.origEnd, delta),
              }
            : e,
        ),
      );
      setDrag({ ...d, curIso: cellIso, moved: true });
    } else if (d.type === "resize-r") {
      const ne = cellIso < d.origStart ? d.origStart : cellIso;
      setEvents((p) =>
        p.map((e) => (e.id === d.eventId ? { ...e, end: ne } : e)),
      );
      setDrag({ ...d, curIso: cellIso, moved: true });
    } else if (d.type === "resize-l") {
      const ns = cellIso > d.origEnd ? d.origEnd : cellIso;
      setEvents((p) =>
        p.map((e) => (e.id === d.eventId ? { ...e, start: ns } : e)),
      );
      setDrag({ ...d, curIso: cellIso, moved: true });
    }
  };

  /* While dragging, hit-test the cursor against week elements. The event bars
     sit on an overlay that swallows cell mouseenter events, so we resolve the
     day under the pointer manually. */
  useEffect(() => {
    if (!drag) return;
    const onMove = (e) => {
      if (!dragRef.current) return;
      const els = weekRefs.current;
      for (let wi = 0; wi < els.length; wi++) {
        const el = els[wi];
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (e.clientY >= r.top && e.clientY <= r.bottom) {
          let col = Math.floor((e.clientX - r.left) / (r.width / 7));
          col = Math.max(0, Math.min(6, col));
          const iso = weekDatesRef.current[wi]?.[col];
          if (iso) onCellEnter(iso);
          return;
        }
      }
    };
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, [drag]);

  /* ——— modal helpers ——— */
  const openNew = (dayIso) =>
    setDraft({
      title: "",
      start: dayIso,
      end: dayIso,
      startTime: DEFAULT_START_TIME,
      endTime: DEFAULT_END_TIME,
      color: COLORS[0].bg,
      notes: [],
      isNew: true,
    });
  const openEdit = (ev) =>
    setDraft({
      startTime: DEFAULT_START_TIME,
      endTime: DEFAULT_END_TIME,
      ...ev,
      isNew: false,
    });
  const closeDraft = () => setDraft(null);

  const saveDraft = () => {
    if (!draft) return;
    let { start, end, startTime, endTime } = draft;
    if (parseISO(end) < parseISO(start)) end = start;
    if (start === end && endTime < startTime) endTime = startTime;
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
    if (draft && !draft.isNew) {
      setEvents((p) => p.filter((e) => e.id !== draft.id));
    }
    closeDraft();
  };

  const eventsOnDay = (dayIso) =>
    events
      .filter((e) => e.start <= dayIso && e.end >= dayIso)
      .sort(
        (a, b) =>
          timeOf(a).localeCompare(timeOf(b)) || a.start.localeCompare(b.start),
      );

  /* create-drag ghost range */
  const ghost =
    drag?.type === "create"
      ? (() => {
          const a = drag.anchorIso;
          const b = drag.curIso || a;
          return { start: a <= b ? a : b, end: a <= b ? b : a };
        })()
      : null;

  return (
    <div className="hobo-grid flex min-h-full flex-col pb-2">
      {/* sticky month header: nav/date range + weekday columns */}
      <div className="sticky top-0 z-30 bg-fuji-content-bg">
        {/* month label + navigation */}
        <div className="relative flex items-center justify-center gap-3 px-3 pt-2 pb-1">
          <button
            onClick={goPrevMonth}
            aria-label="Previous month"
            className="flex h-7 w-7 items-center justify-center rounded-full text-fuji-text-medium transition-colors hover:bg-fuji-sunset-orange/15 hover:text-fuji-text-dark"
          >
            ‹
          </button>
          <span className="min-w-[9rem] text-center text-sm font-semibold tracking-wide text-fuji-text-dark">
            {viewDate.toLocaleDateString(undefined, {
              month: "long",
              year: "numeric",
            })}
          </span>
          <button
            onClick={goNextMonth}
            aria-label="Next month"
            className="flex h-7 w-7 items-center justify-center rounded-full text-fuji-text-medium transition-colors hover:bg-fuji-sunset-orange/15 hover:text-fuji-text-dark"
          >
            ›
          </button>
          <button
            onClick={goToday}
            className="absolute right-3 rounded-full border border-fuji-border px-2.5 py-0.5 text-[11px] font-medium text-fuji-text-medium transition-colors hover:bg-fuji-sunset-orange/15 hover:text-fuji-text-dark"
          >
            Today
          </button>
        </div>

        {/* weekday header */}
        <div className="grid grid-cols-7 border-y border-fuji-border">
          {DAY_NAMES.map((n, i) => (
            <div
              key={n}
              className={`border-r border-fuji-border py-1 text-center text-[10px] font-semibold tracking-widest last:border-r-0 ${
                i >= 5 ? "text-fuji-sunset-orange/80" : "text-fuji-text-medium"
              }`}
            >
              {n}
            </div>
          ))}
        </div>
      </div>

      {/* weeks */}
      <div className="flex flex-1 select-none flex-col">
        {weeks.map((week, wi) => {
          const { segs, laneCount } = layoutWeek(week, events);
          const visible = segs.filter((s) => s.lane < MAX_LANES);
          const hiddenByCol = Array(7).fill(0);
          segs.forEach((s) => {
            if (s.lane >= MAX_LANES)
              for (let c = s.startCol; c <= s.endCol; c++) hiddenByCol[c]++;
          });
          const minH = Math.max(
            4.5,
            1.9 +
              Math.min(laneCount, MAX_LANES) * 1.45 +
              (laneCount > MAX_LANES ? 1.2 : 0),
          );
          return (
            <div
              key={wi}
              data-week
              ref={(el) => {
                weekRefs.current[wi] = el;
                weekDatesRef.current[wi] = week.map(isoDay);
              }}
              className="relative flex flex-1 flex-col"
              style={{ minHeight: `${minH}rem` }}
            >
              {/* base day cells */}
              <div className="grid flex-1 grid-cols-7 grid-rows-1">
                {week.map((d, di) => {
                  const inMonth = d.getMonth() === month;
                  const today = d.toDateString() === todayStr;
                  const weekend = di >= 5;
                  const blank = d > cutoff;
                  if (blank)
                    return (
                      <div
                        key={di}
                        className="border-b border-r border-fuji-border bg-fuji-content-bg/30 last:border-r-0"
                      />
                    );
                  return (
                    <div
                      key={di}
                      onMouseEnter={() => onCellEnter(isoDay(d))}
                      className={`relative flex flex-col border-b border-r border-fuji-border transition-colors last:border-r-0 ${
                        inMonth
                          ? weekend
                            ? "bg-fuji-sky-light/10"
                            : "bg-fuji-paper/40"
                          : "bg-fuji-content-bg/50"
                      } ${
                        today
                          ? "ring-2 ring-inset ring-fuji-sunset-orange/60"
                          : ""
                      }`}
                    >
                      {/* date number — bordered, does NOT start scheduling */}
                      <div className="flex justify-end border border-fuji-border px-1 py-0.5">
                        <span
                          className={`flex h-5 min-w-5 items-center justify-center rounded-md border px-1 text-[11px] tabular-nums ${
                            today
                              ? "border-fuji-sunset-orange bg-fuji-sunset-orange font-bold text-white"
                              : inMonth
                                ? "border-fuji-border text-fuji-text-dark"
                                : "border-fuji-border/60 text-fuji-text-light"
                          }`}
                        >
                          {d.getDate()}
                        </span>
                      </div>
                      {/* larger day block — click/drag here to schedule */}
                      <div
                        onMouseDown={(e) => beginCreate(isoDay(d), e)}
                        className="flex-1 cursor-pointer transition-colors hover:bg-fuji-sky-light/20"
                      />
                    </div>
                  );
                })}
              </div>

              {/* overlay: ghost, bars, "+N more" */}
              <div className="pointer-events-none absolute inset-0">
                {/* create ghost */}
                {ghost &&
                  (() => {
                    const sd = parseISO(ghost.start);
                    const ed = parseISO(ghost.end);
                    if (diffDays(week[0], ed) < 0 || diffDays(week[0], sd) > 6)
                      return null;
                    const sc = Math.max(0, diffDays(week[0], sd));
                    const ec = Math.min(6, diffDays(week[0], ed));
                    return (
                      <div
                        className="absolute rounded border-2 border-dashed border-fuji-sunset-orange/60 bg-fuji-sunset-orange/15"
                        style={{
                          left: `${(sc / 7) * 100}%`,
                          width: `${((ec - sc + 1) / 7) * 100}%`,
                          top: "1.6rem",
                          bottom: "0.3rem",
                        }}
                      />
                    );
                  })()}

                {/* event bars */}
                {visible.map((seg, si) => {
                  const left = (seg.startCol / 7) * 100;
                  const width = ((seg.endCol - seg.startCol + 1) / 7) * 100;
                  const top = 1.6 + seg.lane * 1.45;
                  return (
                    <div
                      key={si}
                      onMouseDown={(e) => beginBarDrag(seg, week, e)}
                      className="group pointer-events-auto absolute flex cursor-grab items-center truncate rounded px-1.5 text-[11px] font-medium leading-[1.25rem] text-white shadow-sm active:cursor-grabbing"
                      style={{
                        left: `calc(${left}% + 2px)`,
                        width: `calc(${width}% - 4px)`,
                        top: `${top}rem`,
                        height: "1.25rem",
                        backgroundColor: seg.ev.color,
                        borderTopLeftRadius: seg.roundLeft ? undefined : 0,
                        borderBottomLeftRadius: seg.roundLeft ? undefined : 0,
                        borderTopRightRadius: seg.roundRight ? undefined : 0,
                        borderBottomRightRadius: seg.roundRight ? undefined : 0,
                      }}
                      title={seg.ev.title}
                    >
                      {seg.roundLeft && (
                        <div className="pointer-events-none absolute left-0 top-0 h-full w-1.5 rounded-l opacity-0 transition-opacity group-hover:bg-white/40 group-hover:opacity-100" />
                      )}
                      <span className="pointer-events-none truncate">
                        {seg.roundLeft
                          ? `${fmtTime(timeOf(seg.ev))} ${seg.ev.title}`
                          : `‹ ${seg.ev.title}`}
                      </span>
                      {seg.roundRight && (
                        <div className="pointer-events-none absolute right-0 top-0 h-full w-1.5 rounded-r opacity-0 transition-opacity group-hover:bg-white/40 group-hover:opacity-100" />
                      )}
                    </div>
                  );
                })}

                {/* "+N more" */}
                {hiddenByCol.map((cnt, c) =>
                  cnt > 0 ? (
                    <button
                      key={`more-${c}`}
                      onMouseDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        setDayList(isoDay(week[c]));
                      }}
                      className="pointer-events-auto absolute text-left text-[10px] font-medium text-fuji-text-medium hover:underline"
                      style={{
                        left: `calc(${(c / 7) * 100}% + 4px)`,
                        width: `calc(${100 / 7}% - 8px)`,
                        top: `${1.6 + MAX_LANES * 1.45}rem`,
                      }}
                    >
                      +{cnt} more
                    </button>
                  ) : null,
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* "+N more" day popup */}
      {dayList && (
        <div
          className="fixed inset-0 z-[10000] flex items-center justify-center bg-fuji-sky-dark/30 p-4 backdrop-blur-sm"
          onClick={() => setDayList(null)}
        >
          <div
            className="w-full max-w-xs rounded-xl border border-fuji-border bg-fuji-paper p-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-fuji-text-dark">
                {parseISO(dayList).toLocaleDateString(undefined, {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                })}
              </h3>
              <button
                onClick={() => setDayList(null)}
                className="text-fuji-text-light hover:text-fuji-text-dark"
              >
                ✕
              </button>
            </div>
            <div className="space-y-1.5">
              {eventsOnDay(dayList).map((ev) => (
                <button
                  key={ev.id}
                  onClick={() => {
                    setDayList(null);
                    openEdit(ev);
                  }}
                  className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm text-fuji-text-dark hover:bg-fuji-content-bg"
                >
                  <span
                    className="h-3 w-3 shrink-0 rounded-full"
                    style={{ backgroundColor: ev.color }}
                  />
                  <span className="w-16 shrink-0 text-xs tabular-nums text-fuji-text-medium">
                    {fmtTime(timeOf(ev))}
                  </span>
                  <span className="truncate">{ev.title}</span>
                </button>
              ))}
            </div>
            <button
              onClick={() => {
                const day = dayList;
                setDayList(null);
                openNew(day);
              }}
              className="mt-3 w-full rounded bg-fuji-sunset-orange px-3 py-1.5 text-sm font-medium text-white hover:opacity-90"
            >
              + Add event
            </button>
          </div>
        </div>
      )}

      {/* event dashboard popup */}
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

            <div className="mb-3 flex items-center gap-2 text-sm">
              <label className="w-12 shrink-0 text-fuji-text-medium">
                Start
              </label>
              <input
                type="date"
                value={draft.start}
                onChange={(e) => setDraft({ ...draft, start: e.target.value })}
                className="flex-1 rounded border border-fuji-border bg-white px-2 py-1 text-fuji-text-dark"
              />
              <input
                type="time"
                value={draft.startTime}
                onChange={(e) =>
                  setDraft({ ...draft, startTime: e.target.value })
                }
                className="w-28 rounded border border-fuji-border bg-white px-2 py-1 text-fuji-text-dark"
              />
            </div>
            <div className="mb-4 flex items-center gap-2 text-sm">
              <label className="w-12 shrink-0 text-fuji-text-medium">End</label>
              <input
                type="date"
                value={draft.end}
                min={draft.start}
                onChange={(e) => setDraft({ ...draft, end: e.target.value })}
                className="flex-1 rounded border border-fuji-border bg-white px-2 py-1 text-fuji-text-dark"
              />
              <input
                type="time"
                value={draft.endTime}
                onChange={(e) =>
                  setDraft({ ...draft, endTime: e.target.value })
                }
                className="w-28 rounded border border-fuji-border bg-white px-2 py-1 text-fuji-text-dark"
              />
            </div>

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
