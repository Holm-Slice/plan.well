// // This code is a React component that represents a day planner interface.
// // It includes a sidebar with a calendar, a main content area with hourly blocks,
// // and a sidebar for weekly goals. The component uses Tailwind CSS for styling.
// // The main content area is scrollable, and the header displays the selected date,
// // current time, and temperature. The component also includes a fixed thoughts bar
// // at the bottom of the screen. The `HourBlock` component is used to render each
// // hour block in the main content area, and the `ThoughtsBar` component is used
// // to render the fixed thoughts bar. The `currentHourRef` is used to scroll to
// // the current hour block when the component mounts. The `hours` array is used
// // to generate the hourly blocks, and the `currentTime` and `temperature`
// // variables are used to display the current time and temperature in the header.

// src / components / DayPlanner.jsx;
// import React, { useEffect, useState } from "react";
// import Header from "./Header";
// import ThoughtsBar from "./ThoughtsBar";
// import MainContent from "./MainContent";
// import Calendar from "react-calendar";
// import "react-calendar/dist/Calendar.css";

// export default function DayPlanner() {
//   const [currentTime, setCurrentTime] = useState("");
//   const [temperature, setTemperature] = useState("--");
//   const [selectedDate, setSelectedDate] = useState(new Date());
//   const [tasks, setTasks] = useState(() => {
//     const saved = localStorage.getItem("weeklyGoals");
//     return saved ? JSON.parse(saved) : [{ text: "", completed: false }];
//   });

//   // Time + Weather Effect
//   useEffect(() => {
//     const updateTime = () => {
//       const now = new Date();
//       const hours = now.getHours().toString().padStart(2, "0");
//       const minutes = now.getMinutes().toString().padStart(2, "0");
//       setCurrentTime(`${hours}:${minutes}`);
//     };

//     updateTime();
//     const timer = setInterval(updateTime, 60000);

//     navigator.geolocation.getCurrentPosition((position) => {
//       const { latitude, longitude } = position.coords;
//       fetch(
//         `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&units=metric&appid=YOUR_API_KEY`
//       )
//         .then((res) => res.json())
//         .then((data) => setTemperature(Math.round(data.main.temp)))
//         .catch(() => setTemperature("--"));
//     });

//     return () => clearInterval(timer);
//   }, []);

//   // Persist weekly goals
//   useEffect(() => {
//     localStorage.setItem("weeklyGoals", JSON.stringify(tasks));
//   }, [tasks]);

//   return (
//     <div className="grid grid-cols-[250px_1fr_300px] min-h-screen bg-gray-100 relative">
//       {/* LEFT SIDEBAR: Calendar */}
//       <div className="sticky top-0 h-screen overflow-y-auto bg-white border-r border-gray-200 p-4">
//         <Calendar value={selectedDate} onChange={setSelectedDate} />
//       </div>

//       {/* CENTER COLUMN: Header + Hour Blocks */}
//       <div className="flex flex-col h-screen overflow-hidden">
//         <Header
//           currentTime={currentTime}
//           temperature={temperature}
//           selectedDate={selectedDate}
//         />
//         <div className="flex-1 overflow-y-auto">
//           <MainContent />
//         </div>
//       </div>

//       {/* RIGHT SIDEBAR: Weekly Goals */}
//       <div className="sticky top-0 h-screen overflow-y-auto bg-white border-l border-gray-200 p-4">
//         <h2 className="text-lg font-semibold mb-2">Weekly Goals</h2>
//         <ul className="space-y-2">
//           {tasks.map((task, idx) => (
//             <li key={idx} className="flex items-center gap-2">
//               <input
//                 type="checkbox"
//                 checked={task.completed}
//                 onChange={() => {
//                   const updated = [...tasks];
//                   updated[idx].completed = !updated[idx].completed;
//                   setTasks(updated);
//                 }}
//                 className="accent-blue-600"
//               />
//               <input
//                 type="text"
//                 className={`flex-1 border border-gray-300 rounded px-2 py-1 ${
//                   task.completed ? "line-through text-gray-400" : ""
//                 }`}
//                 placeholder={`Goal ${idx + 1}`}
//                 value={task.text}
//                 onChange={(e) => {
//                   const updated = [...tasks];
//                   updated[idx].text = e.target.value;
//                   setTasks(updated);
//                 }}
//               />
//               <button
//                 onClick={() => {
//                   const updated = [...tasks];
//                   updated.splice(idx, 1);
//                   setTasks(updated);
//                 }}
//                 className="text-red-500 hover:underline text-sm"
//                 title="Remove goal"
//               >
//                 ✕
//               </button>
//             </li>
//           ))}
//         </ul>
//         <button
//           onClick={() => setTasks([...tasks, { text: "", completed: false }])}
//           className="mt-2 text-blue-600 hover:underline text-sm"
//         >
//           + Add Task
//         </button>
//       </div>

//       {/* BOTTOM: Thoughts Bar */}
//       <ThoughtsBar />
//     </div>
//   );
// }
// src/components/DayPlanner.jsx
// src/components/DayPlanner.jsx

import React, { useEffect, useRef, useState } from "react";
import Header from "./Header";
import ThoughtsBar from "./ThoughtsBar";
import MainContent from "./MainContent";
import Calendar from "react-calendar";
import "react-calendar/dist/Calendar.css";

/* ───── reusable Goals list ───── */
/* ░░ Up‑to‑date Goals component ░░
   • auto‑growing textarea that wraps text
   • placeholder “Goal #”
   • remove button always visible (no x‑scroll)
   • Add‑Task button scrolls into view and never hides under Thoughts bar */
function Goals({ tasks, onAdd, onToggle, onEdit, onRemove, listRef }) {
  /* auto‑resize textarea */
  const handleInput = (e, i) => {
    e.target.style.height = "auto";
    e.target.style.height = `${e.target.scrollHeight}px`;
    onEdit(i, e.target.value);
  };

  return (
    <section className="flex flex-col flex-1 min-h-0">
      <h2 className="text-lg font-semibold mb-3">Weekly Goals</h2>

      {/* scrollable container (x‑scroll hidden) */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden space-y-3 pr-1 pb-24">
        <ul ref={listRef} className="space-y-3">
          {tasks.map((t, i) => (
            <li key={i} className="flex items-start gap-2">
              {/* checkbox */}
              <input
                type="checkbox"
                checked={t.completed}
                onChange={() => onToggle(i)}
                className="mt-2 shrink-0 accent-blue-600"
              />

              {/* auto‑growing, wrapping textarea */}
              <textarea
                value={t.text}
                onChange={(e) => handleInput(e, i)}
                rows={1}
                placeholder={`Goal ${i + 1}`}
                className={`
                  flex-1 resize-none overflow-hidden border border-gray-300 rounded px-2 py-1
                  whitespace-pre-wrap break-words
                  ${t.completed ? "line-through text-gray-400" : ""}
                `}
              />

              {/* remove button */}
              <button
                onClick={() => onRemove(i)}
                className="mt-2 shrink-0 text-red-500 hover:underline text-sm"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>

        {/* add‑task button directly under last goal */}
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
          className="text-blue-600 hover:underline text-sm"
        >
          + Add Task
        </button>
      </div>
    </section>
  );
}

/* ───── main component ───── */
export default function DayPlanner() {
  /* clock & temp */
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
          .padStart(2, "0")}`
      );
    };
    tick();
    const id = setInterval(tick, 60_000);

    navigator.geolocation.getCurrentPosition(({ coords }) => {
      fetch(
        `https://api.openweathermap.org/data/2.5/weather?lat=${coords.latitude}&lon=${coords.longitude}&units=metric&appid=YOUR_API_KEY`
      )
        .then((r) => r.json())
        .then((d) => setTemp(Math.round(d.main.temp)))
        .catch(() => setTemp("--"));
    });
    return () => clearInterval(id);
  }, []);

  /* goals state */
  const [tasks, setTasks] = useState(() =>
    JSON.parse(localStorage.getItem("weeklyGoals") || "[]")
  );
  const listRef = useRef(null);

  const add = () => setTasks((p) => [...p, { text: "", completed: false }]);
  const toggle = (i) =>
    setTasks((p) =>
      p.map((t, idx) => (idx === i ? { ...t, completed: !t.completed } : t))
    );
  const edit = (i, text) =>
    setTasks((p) => p.map((t, idx) => (idx === i ? { ...t, text } : t)));
  const remove = (i) => setTasks((p) => p.filter((_, idx) => idx !== i));

  useEffect(() => {
    localStorage.setItem("weeklyGoals", JSON.stringify(tasks));
  }, [tasks]);

  /* small‑screen sidebar toggle */
  const [open, setOpen] = useState(false);

  /* dynamic grid cols on small */
  const smallGrid = open ? "grid-cols-[2fr_1fr]" : "grid-cols-1";

  return (
    <div className="flex flex-col min-h-screen bg-gray-100">
      {/* header */}
      <div className="sticky top-0 z-50 bg-white shadow">
        <Header
          currentTime={clock}
          temperature={temp}
          selectedDate={date}
          onToggleSidebar={() => setOpen((o) => !o)}
        />
      </div>

      {/* main area */}
      <div
        className={`flex-1 grid ${smallGrid} md:grid-cols-[300px_1fr_300px] min-h-0 overflow-hidden transition-[grid-template-columns] duration-300`}
      >
        {/* left sidebar (md+) */}
        <aside className="hidden md:flex flex-col gap-4 sticky top-[4rem] h-[calc(100vh-4rem)] overflow-y-auto bg-white border-r border-gray-200 p-4">
          <Calendar value={date} onChange={setDate} />
          <iframe
            className="w-full h-52 rounded-lg"
            loading="lazy"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            src="https://open.spotify.com/embed/playlist/2Xs2W2dIdFURmRifCJsm56?utm_source=generator"
          />
        </aside>

        {/* timeline */}
        <main className="overflow-y-auto h-[calc(100vh-4rem)] px-2">
          <MainContent />
        </main>

        {/* right sidebar (md+) */}
        <aside className="hidden md:flex sticky top-[4rem] h-[calc(100vh-4rem)] overflow-y-auto bg-white border-l border-gray-200 p-4">
          <Goals
            tasks={tasks}
            onAdd={add}
            onToggle={toggle}
            onEdit={edit}
            onRemove={remove}
            listRef={listRef}
          />
        </aside>

        {/* right sidebar SMALL (only when open) */}
        {open && (
          <aside className="sticky top-[4rem] h-[calc(100vh-4rem)] overflow-y-auto bg-white border-l border-gray-200 p-4 flex flex-col gap-2 md:hidden">
            {/* close btn inside sidebar */}
            <button
              onClick={() => setOpen(false)}
              className="self-end text-xl text-gray-500"
            >
              ✕
            </button>

            <Goals
              tasks={tasks}
              onAdd={add}
              onToggle={toggle}
              onEdit={edit}
              onRemove={remove}
              listRef={listRef}
            />

            {/* Spotify embed */}
            <iframe
              className="w-full h-80 rounded-lg"
              loading="lazy"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              src="https://open.spotify.com/embed/playlist/37i9dQZF1EIfjzgnbx4yqL?utm_source=generator"
            />
          </aside>
        )}
      </div>

      {/* thoughts bar */}
      <div className="mb-8">
        <ThoughtsBar />
      </div>
    </div>
  );
}

//
