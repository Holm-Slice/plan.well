import React, { useState } from "react";

export default function QuarterBlock({ label }) {
  const [text, setText] = useState("");

  return (
    <div className="border-t border-gray-100 px-1 py-0.5">
      <label className="text-xs text-gray-400 block">{label}</label>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="w-full text-sm p-1 border border-gray-200 rounded resize-none bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
        rows={1}
        placeholder="Add note or agenda..."
      />
    </div>
  );
}
