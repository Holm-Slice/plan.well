import React, { useState } from "react";

export default function QuarterBlock({ minute, first }) {
  const [text, setText] = useState("");

  return (
    <div
      className={`flex items-start gap-1.5 px-1.5 min-h-[1.6rem] ${
        first ? "" : "border-t border-dotted hobo-rule"
      }`}
    >
      <span className="w-6 shrink-0 pt-1 text-[10px] tabular-nums text-fuji-text-light">
        :{minute}
      </span>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="hobo-write py-1"
        rows={1}
        placeholder=""
      />
    </div>
  );
}
