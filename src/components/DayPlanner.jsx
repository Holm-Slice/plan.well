// import React, { useEffect, useState } from "react";
// import Sidebar from "./Sidebar";
// import Header from "./Header";
// import MainContent from "./MainContent";
// import WeeklyGoals from "./WeeklyGoals";
// import ThoughtsBar from "./ThoughtsBar";

// export default function DayPlanner() {
//   const [currentTime, setCurrentTime] = useState("");
//   const [temperature, setTemperature] = useState("--");
//   const [selectedDate, setSelectedDate] = useState(new Date());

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

//   return (
//     <div className="grid grid-cols-[250px_1fr_300px] h-[calc(100vh-4rem)]">
//       <Sidebar selectedDate={selectedDate} setSelectedDate={setSelectedDate} />
//       <div className="flex flex-col">
//         <Header
//           currentTime={currentTime}
//           temperature={temperature}
//           selectedDate={selectedDate}
//         />
//         <MainContent />
//       </div>
//       <WeeklyGoals />
//       <ThoughtsBar />
//     </div>
//   );
// }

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

// src/components/DayPlanner.jsx
import React, { useEffect, useState } from "react";
import Header from "./Header";
import ThoughtsBar from "./ThoughtsBar";
import MainContent from "./MainContent";
import Calendar from "react-calendar";
import "react-calendar/dist/Calendar.css";

export default function DayPlanner() {
  const [currentTime, setCurrentTime] = useState("");
  const [temperature, setTemperature] = useState("--");
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [tasks, setTasks] = useState(() => {
    const saved = localStorage.getItem("weeklyGoals");
    return saved ? JSON.parse(saved) : [{ text: "", completed: false }];
  });

  // Time + Weather Effect
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const hours = now.getHours().toString().padStart(2, "0");
      const minutes = now.getMinutes().toString().padStart(2, "0");
      setCurrentTime(`${hours}:${minutes}`);
    };

    updateTime();
    const timer = setInterval(updateTime, 60000);

    navigator.geolocation.getCurrentPosition((position) => {
      const { latitude, longitude } = position.coords;
      fetch(
        `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&units=metric&appid=YOUR_API_KEY`
      )
        .then((res) => res.json())
        .then((data) => setTemperature(Math.round(data.main.temp)))
        .catch(() => setTemperature("--"));
    });

    return () => clearInterval(timer);
  }, []);

  // Persist weekly goals
  useEffect(() => {
    localStorage.setItem("weeklyGoals", JSON.stringify(tasks));
  }, [tasks]);

  return (
    <div className="grid grid-cols-[250px_1fr_300px] min-h-screen bg-gray-100 relative">
      {/* LEFT SIDEBAR: Calendar */}
      <div className="sticky top-0 h-screen overflow-y-auto bg-white border-r border-gray-200 p-4">
        <Calendar value={selectedDate} onChange={setSelectedDate} />
      </div>

      {/* CENTER COLUMN: Header + Hour Blocks */}
      <div className="flex flex-col h-screen overflow-hidden">
        <Header
          currentTime={currentTime}
          temperature={temperature}
          selectedDate={selectedDate}
        />
        <div className="flex-1 overflow-y-auto">
          <MainContent />
        </div>
      </div>

      {/* RIGHT SIDEBAR: Weekly Goals */}
      <div className="sticky top-0 h-screen overflow-y-auto bg-white border-l border-gray-200 p-4">
        <h2 className="text-lg font-semibold mb-2">Weekly Goals</h2>
        <ul className="space-y-2">
          {tasks.map((task, idx) => (
            <li key={idx} className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={task.completed}
                onChange={() => {
                  const updated = [...tasks];
                  updated[idx].completed = !updated[idx].completed;
                  setTasks(updated);
                }}
                className="accent-blue-600"
              />
              <input
                type="text"
                className={`flex-1 border border-gray-300 rounded px-2 py-1 ${
                  task.completed ? "line-through text-gray-400" : ""
                }`}
                placeholder={`Goal ${idx + 1}`}
                value={task.text}
                onChange={(e) => {
                  const updated = [...tasks];
                  updated[idx].text = e.target.value;
                  setTasks(updated);
                }}
              />
              <button
                onClick={() => {
                  const updated = [...tasks];
                  updated.splice(idx, 1);
                  setTasks(updated);
                }}
                className="text-red-500 hover:underline text-sm"
                title="Remove goal"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
        <button
          onClick={() => setTasks([...tasks, { text: "", completed: false }])}
          className="mt-2 text-blue-600 hover:underline text-sm"
        >
          + Add Task
        </button>
      </div>

      {/* BOTTOM: Thoughts Bar */}
      <ThoughtsBar />
    </div>
  );
}
