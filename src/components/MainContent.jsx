import React, { useEffect, useRef } from "react";
import HourBlock from "./HourBlock";

export default function MainContent() {
  const hours = Array.from({ length: 24 }, (_, i) => i);
  const currentHourRef = useRef(null);

  useEffect(() => {
    if (currentHourRef.current) {
      currentHourRef.current.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  }, []);

  const currentHour = new Date().getHours();

  return (
    <div className="divide-y divide-gray-200 pr-2">
      {hours.map((hour) => (
        <HourBlock
          key={hour}
          hour={hour}
          scrollRef={hour === currentHour ? currentHourRef : null}
        />
      ))}
    </div>
  );
}

// This component is the main content area of a planner application. It displays a list of hour blocks, each representing an hour of the day. Each hour block contains four quarter blocks, allowing the user to add notes or agendas for each quarter hour.
