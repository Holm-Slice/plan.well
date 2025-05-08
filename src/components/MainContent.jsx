import React, { useEffect, useRef } from "react";
import HourBlock from "./HourBlock";

export default function MainContent() {
  const containerRef = useRef(null);
  const focusRef = useRef(null);
  const curHour = new Date().getHours();

  useEffect(() => {
    focusRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  return (
    <div ref={containerRef} className="divide-y divide-gray-200 pb-32">
      {Array.from({ length: 24 }, (_, h) => (
        <HourBlock
          key={h}
          hour={h}
          scrollRef={h === curHour ? focusRef : null}
        />
      ))}
    </div>
  );
}

// This component is the main content area of a planner application. It displays a list of hour blocks, each representing an hour of the day. Each hour block contains four quarter blocks, allowing the user to add notes or agendas for each quarter hour.
