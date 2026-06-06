import React from "react";
import QuarterBlock from "./QuarterBlock";

export default function HourBlock({ hour, scrollRef, isCurrent }) {
  return (
    <div
      ref={scrollRef}
      className={`flex scroll-mt-20 border-b hobo-rule ${
        isCurrent ? "bg-fuji-sunset-orange/10" : ""
      }`}
    >
      {/* time gutter */}
      <div className="w-12 shrink-0 border-r border-fuji-border pt-1 pr-1.5 text-right">
        <span
          className={`text-xs tabular-nums ${
            isCurrent
              ? "font-bold text-fuji-sunset-orange"
              : "font-medium text-fuji-text-medium"
          }`}
        >
          {hour.toString().padStart(2, "0")}
        </span>
      </div>

      {/* quarter-hour writing lines */}
      <div className="flex-1 grid grid-rows-4">
        {["00", "15", "30", "45"].map((min, idx) => (
          <QuarterBlock
            key={min}
            minute={min}
            label={`${hour.toString().padStart(2, "0")}:${min}`}
            first={idx === 0}
          />
        ))}
      </div>
    </div>
  );
}
// This component represents an hour block in a weekly planner. It displays the hour and divides it into four quarter blocks (00, 15, 30, 45 minutes). The `scrollRef` prop is used to manage scrolling behavior.
