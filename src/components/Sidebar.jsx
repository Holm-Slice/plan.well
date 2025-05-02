import React from "react";
import Calendar from "react-calendar";
import "react-calendar/dist/Calendar.css";

export default function Sidebar({ selectedDate, setSelectedDate }) {
  return (
    <div className="sticky top-0 z-40 bg-white h-fit self-start border-r border-gray-200 p-4 text-sm font-medium">
      <Calendar
        onChange={setSelectedDate}
        value={selectedDate}
        className="border-none"
      />
    </div>
  );
}
// This component is a sidebar that contains a calendar. It allows the user to select a date, which is then passed to the parent component through the setSelectedDate function. The selected date is also displayed in the calendar.
