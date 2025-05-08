import React from "react";
import QuarterBlock from "./QuarterBlock";

export default function HourBlock({ hour, scrollRef }) {
  return (
    <div ref={scrollRef} className="flex border-b border-gray-200 scroll-mt-16">
      <div className="w-16 py-1 text-center text-sm text-gray-500 font-semibold border-r border-gray-100">
        {hour.toString().padStart(2, "0")}:00
      </div>
      <div className="flex-1 grid grid-rows-4">
        {["00", "15", "30", "45"].map((min) => (
          <QuarterBlock
            key={min}
            label={`${hour.toString().padStart(2, "0")}:${min}`}
          />
        ))}
      </div>
    </div>
  );
}
// This component represents an hour block in a weekly planner. It displays the hour and divides it into four quarter blocks (00, 15, 30, 45 minutes). The `scrollRef` prop is used to manage scrolling behavior.
