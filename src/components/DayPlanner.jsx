import React, { useEffect, useRef, useState } from "react";
import Header from "./Header";
import ThoughtsBar from "./ThoughtsBar";
import DayView from "./DayView";
import WeekView from "./WeekView";
import MonthView from "./MonthView";
import SpotifyPlayer from "./SpotifyPlayer"; // Import the new component
import { isoDay } from "./timeGrid";

/* ███─ Goals helper (reusable: weekly or per-day) ─███ */
function Goals({ title, tasks, onAdd, onToggle, onEdit, onRemove, listRef }) {
  const autoSize = (e, i) => {
    e.target.style.height = "auto";
    e.target.style.height = `${e.target.scrollHeight}px`;
    onEdit(i, e.target.value);
  };

  return (
    <section className="flex flex-col flex-1 min-h-0">
      <h2 className="text-lg font-semibold mb-3">{title}</h2>
      <div className="flex-1 overflow-y-auto overflow-x-hidden space-y-3 pr-1 pb-24">
        <ul ref={listRef} className="space-y-3">
          {tasks.map((t, i) => (
            <li key={i} className="flex items-start gap-2">
              <input
                type="checkbox"
                checked={t.completed}
                onChange={() => onToggle(i)}
                className="mt-2 shrink-0 accent-fuji-sunset-orange"
              />
              <textarea
                value={t.text}
                onChange={(e) => autoSize(e, i)}
                rows={1}
                placeholder={`Goal ${i + 1}`}
                className={`flex-1 resize-none overflow-hidden border border-fuji-border rounded px-2 py-1 whitespace-pre-wrap break-words focus:outline-none focus:ring-2 focus:ring-fuji-sunset-orange ${
                  t.completed ? "line-through text-fuji-text-light" : ""
                }`}
              />
              <button
                onClick={() => onRemove(i)}
                className="mt-2 shrink-0 text-fuji-sunset-orange hover:underline text-sm"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
        <button
          onClick={() => {
            onAdd();
            setTimeout(() => {
              listRef.current?.lastElementChild?.scrollIntoView({
                behavior: "smooth",
                block: "end",
              });
            }, 0);
          }}
          className="text-fuji-sunset-orange hover:underline text-sm"
        >
          + Add Task
        </button>
      </div>
    </section>
  );
}

/* ███─ DayPlanner ─███ */
export default function DayPlanner() {
  /* ——— (1)  establish a CSS variable with ResizeObserver ——— */
  const headerRef = useRef(null);
  useEffect(() => {
    const setVar = () => {
      const h = headerRef.current?.offsetHeight || 0;
      document.documentElement.style.setProperty("--header-h", `${h}px`);
    };
    setVar(); // initial
    const ro = new ResizeObserver(setVar); // watch future changes
    if (headerRef.current) ro.observe(headerRef.current);
    window.addEventListener("resize", setVar); // orientation change
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", setVar);
    };
  }, []);

  /* ——— (2)  small-screen sidebar toggle ——— */
  const [open, setOpen] = useState(false);
  const smallGrid = open ? "grid-cols-[2fr_1fr]" : "grid-cols-1";

  /* ——— (2b)  day / week tab ——— */
  const [view, setView] = useState("day"); // "day" | "week" | "month"

  /* Month view spans full width; day/week keep the left sidebar */
  const gridCols =
    view === "month" ? "md:grid-cols-1" : "md:grid-cols-[300px_1fr]";

  /* ——— (3)  clock & weather (unchanged) ——— */
  const [clock, setClock] = useState("");
  const [temp, setTemp] = useState("--");
  const [date, setDate] = useState(new Date());
  useEffect(() => {
    const tick = () => {
      const d = new Date();
      setClock(
        `${d.getHours().toString().padStart(2, "0")}:${d
          .getMinutes()
          .toString()
          .padStart(2, "0")}`,
      );
    };
    tick();
    const id = setInterval(tick, 60_000);
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      fetch(
        `https://api.openweathermap.org/data/2.5/weather?lat=${coords.latitude}&lon=${coords.longitude}&units=metric&appid=YOUR_API_KEY`,
      )
        .then((r) => r.json())
        .then((d) => setTemp(Math.round(d.main.temp)))
        .catch(() => setTemp("--"));
    });
    return () => clearInterval(id);
  }, []);

  /* ——— (4)  weekly goals state ——— */
  const [tasks, setTasks] = useState(() =>
    JSON.parse(localStorage.getItem("weeklyGoals") || "[]"),
  );
  const listRef = useRef(null);
  const add = () => setTasks((p) => [...p, { text: "", completed: false }]);
  const toggle = (i) =>
    setTasks((p) =>
      p.map((t, idx) => (idx === i ? { ...t, completed: !t.completed } : t)),
    );
  const edit = (i, txt) =>
    setTasks((p) => p.map((t, idx) => (idx === i ? { ...t, text: txt } : t)));
  const remove = (i) => setTasks((p) => p.filter((_, idx) => idx !== i));
  useEffect(
    () => localStorage.setItem("weeklyGoals", JSON.stringify(tasks)),
    [tasks],
  );

  /* ——— (4a)  daily goals state — a checklist per calendar day ——— */
  const dayKey = isoDay(date);
  const dailyListRef = useRef(null);
  const [dailyAll, setDailyAll] = useState(() =>
    JSON.parse(localStorage.getItem("dailyGoals") || "{}"),
  );
  useEffect(
    () => localStorage.setItem("dailyGoals", JSON.stringify(dailyAll)),
    [dailyAll],
  );
  const dayTasks = dailyAll[dayKey] || [];
  const setDay = (fn) =>
    setDailyAll((p) => ({ ...p, [dayKey]: fn(p[dayKey] || []) }));
  const dayAdd = () => setDay((l) => [...l, { text: "", completed: false }]);
  const dayToggle = (i) =>
    setDay((l) =>
      l.map((t, idx) => (idx === i ? { ...t, completed: !t.completed } : t)),
    );
  const dayEdit = (i, txt) =>
    setDay((l) => l.map((t, idx) => (idx === i ? { ...t, text: txt } : t)));
  const dayRemove = (i) => setDay((l) => l.filter((_, idx) => idx !== i));

  /* ——— (4b)  unified scheduled events shared by day / week / month ——— */
  const [events, setEvents] = useState(() => {
    const unified = localStorage.getItem("hoboEvents");
    if (unified) return JSON.parse(unified);
    // one-time migration: merge the old per-view stores, de-duped by id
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
  useEffect(
    () => localStorage.setItem("hoboEvents", JSON.stringify(events)),
    [events],
  );

  /* ——— (5)  sidebars / timeline share same style ——— */
  const sticky =
    "sticky top-0 h-screen overflow-y-auto bg-fuji-content-bg"; /* Updated background */
  const padVar = {
    paddingTop: "var(--header-h)",
    height: "calc(100vh - var(--header-h))",
  };

  return (
    <div className="flex flex-col min-h-screen">
      {/* Header (ref for measurement) */}
      <Header
        ref={headerRef}
        currentTime={clock}
        temperature={temp}
        selectedDate={date}
        onToggleSidebar={() => setOpen((o) => !o)}
      />

      {/* Main grid */}
      <div
        className={`flex-1 grid ${smallGrid} ${gridCols} min-h-0 overflow-hidden transition-[grid-template-columns] duration-300`}
      >
        {/* Left sidebar md+ — hidden in month view for a full-width calendar */}
        {view !== "month" && (
          <aside
            className={`${sticky} hidden md:flex flex-col gap-4 border-r border-fuji-border p-4`}
            style={padVar}
          >
            <SpotifyPlayer />
            {view === "day" && (
              <Goals
                title="Daily Goals"
                tasks={dayTasks}
                onAdd={dayAdd}
                onToggle={dayToggle}
                onEdit={dayEdit}
                onRemove={dayRemove}
                listRef={dailyListRef}
              />
            )}
            {view === "week" && (
              <Goals
                title="Weekly Goals"
                tasks={tasks}
                onAdd={add}
                onToggle={toggle}
                onEdit={edit}
                onRemove={remove}
                listRef={listRef}
              />
            )}
          </aside>
        )}

        {/* Timeline */}
        <main
          className="flex flex-col h-[calc(100vh-6rem)] overflow-hidden bg-fuji-paper"
          style={padVar}
        >
          {/* Day / Week tabs */}
          <div className="flex justify-center gap-2 border-b border-fuji-border bg-fuji-content-bg/60 py-2">
            <button
              onClick={() => setView("day")}
              className={`hobo-tab ${view === "day" ? "hobo-tab--active" : ""}`}
            >
              Day
            </button>
            <button
              onClick={() => setView("week")}
              className={`hobo-tab ${view === "week" ? "hobo-tab--active" : ""}`}
            >
              Week
            </button>
            <button
              onClick={() => setView("month")}
              className={`hobo-tab ${view === "month" ? "hobo-tab--active" : ""}`}
            >
              Month
            </button>
          </div>

          <div className="flex-1 overflow-y-auto">
            {view === "day" ? (
              <DayView date={date} events={events} setEvents={setEvents} />
            ) : view === "week" ? (
              <WeekView date={date} events={events} setEvents={setEvents} />
            ) : (
              <MonthView date={date} events={events} setEvents={setEvents} />
            )}
          </div>
        </main>

        {/* Right sidebar small (mobile toggle) */}
        {open && (
          <aside
            className={`${sticky} md:hidden flex flex-col gap-4 border-l border-fuji-border p-4`}
            style={padVar}
          >
            <button
              onClick={() => setOpen(false)}
              className="self-end text-xl text-fuji-text-light"
            >
              ✕
            </button>
            <SpotifyPlayer />
            {view === "day" && (
              <Goals
                title="Daily Goals"
                tasks={dayTasks}
                onAdd={dayAdd}
                onToggle={dayToggle}
                onEdit={dayEdit}
                onRemove={dayRemove}
                listRef={dailyListRef}
              />
            )}
            {view === "week" && (
              <Goals
                title="Weekly Goals"
                tasks={tasks}
                onAdd={add}
                onToggle={toggle}
                onEdit={edit}
                onRemove={remove}
                listRef={listRef}
              />
            )}
          </aside>
        )}
      </div>
    </div>
  );
}
