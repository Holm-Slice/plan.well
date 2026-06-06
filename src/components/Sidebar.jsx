import React from "react";
import Calendar from "react-calendar";
import "react-calendar/dist/Calendar.css";

export default function Sidebar({ selectedDate, setSelectedDate }) {
  return (
    <div className="sticky top-0 h-[calc(100vh-6rem)] overflow-y-auto bg-white border-r border-gray-200 p-4">
      <Calendar
        onChange={setSelectedDate}
        value={selectedDate}
        className="border-none"
      />
    </div>
  );
}
// This component is a sidebar that contains a calendar. It allows the user to select a date, which is then passed to the parent component through the setSelectedDate function. The selected date is also displayed in the calendar.
