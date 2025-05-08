// // src/components/Header.jsx
// export default function Header({ currentTime, temperature, selectedDate }) {
//   return (
//     <div className="sticky top-0 z-50 bg-white px-6 py-4 border-b border-gray-200">
//       <h1 className="text-xl font-semibold">
//         {selectedDate.toLocaleDateString(undefined, {
//           weekday: "long",
//           year: "numeric",
//           month: "long",
//           day: "numeric",
//         })}
//       </h1>
//       <div className="flex items-center gap-4 mt-2">
//         <span className="text-lg font-bold">{currentTime}</span>
//         <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center">
//           <span className="text-xs">{temperature}°</span>
//         </div>
//       </div>
//     </div>
//   );
// }
// src/components/Header.jsx

// src/components/Header.jsx
import React from "react";

export default function Header({
  currentTime,
  temperature,
  selectedDate,
  onToggleSidebar,
}) {
  return (
    <header className="border-b border-gray-200">
      <div className="flex items-center justify-between px-4 py-3 md:py-4">
        {/* LEFT spacer so title stays centered on small */}
        <span className="block md:hidden w-6" />

        {/* Center title */}
        <div className="flex flex-col items-center flex-1 md:py-1">
          <h1 className="text-lg md:text-xl font-semibold text-center">
            {selectedDate.toLocaleDateString(undefined, {
              weekday: "long",
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </h1>
          <span className="text-sm text-gray-600 font-medium">
            {currentTime} | {temperature}°
          </span>
        </div>

        {/* ☰ toggle on the RIGHT (sm only) */}
        <button
          onClick={onToggleSidebar}
          className="block md:hidden text-2xl text-blue-600 w-6 text-right"
          title="Open sidebar"
        >
          ☰
        </button>
      </div>
    </header>
  );
}
