import React, { useEffect, useRef } from "react";
import HourBlock from "./HourBlock";

export default function MainContent({ date = new Date() }) {
  const containerRef = useRef(null);
  const focusRef = useRef(null);
  const curHour = new Date().getHours();
  const isToday = date.toDateString() === new Date().toDateString();

  useEffect(() => {
    focusRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, []);

  return (
    <div ref={containerRef} className="hobo-grid min-h-full pb-32">
      {/* Hobonichi-style date banner */}
      <div className="flex items-end justify-between border-b border-fuji-border px-4 py-3">
        <div>
          <div className="text-3xl font-bold leading-none text-fuji-text-dark tabular-nums">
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

      {/* Hourly timeline */}
      <div>
        {Array.from({ length: 24 }, (_, h) => (
          <HourBlock
            key={h}
            hour={h}
            isCurrent={isToday && h === curHour}
            scrollRef={isToday && h === curHour ? focusRef : null}
          />
        ))}
      </div>
    </div>
  );
}

// This component is the main content area of a planner application. It displays a list of hour blocks, each representing an hour of the day. Each hour block contains four quarter blocks, allowing the user to add notes or agendas for each quarter hour.
