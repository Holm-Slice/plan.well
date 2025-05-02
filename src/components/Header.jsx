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

import React from "react";

export default function Header({ currentTime, temperature, selectedDate }) {
  return (
    <div className="bg-white shadow px-6 py-4 border-b border-gray-200">
      <div className="text-center">
        <h1 className="text-xl font-semibold">
          {selectedDate.toLocaleDateString(undefined, {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
        </h1>
        <div className="mt-1 text-sm text-gray-500 font-medium">
          {currentTime} | {temperature}°
        </div>
      </div>
    </div>
  );
}
