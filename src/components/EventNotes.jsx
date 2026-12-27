import React, { useRef } from "react";

/**
 * Bulleted comment / notes editor for the event scheduler popup.
 * `notes` is an array of strings (one bullet per entry).
 */
export default function EventNotes({ notes = [], onChange }) {
  const inputs = useRef([]);

  const update = (i, value) =>
    onChange(notes.map((n, idx) => (idx === i ? value : n)));

  const addAfter = (i) => {
    const next = [...notes];
    next.splice(i + 1, 0, "");
    onChange(next);
    setTimeout(() => inputs.current[i + 1]?.focus(), 0);
  };

  const removeAt = (i) => {
    onChange(notes.filter((_, idx) => idx !== i));
    setTimeout(() => inputs.current[Math.max(0, i - 1)]?.focus(), 0);
  };

  const onKeyDown = (e, i) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addAfter(i);
    } else if (e.key === "Backspace" && notes[i] === "" && notes.length > 0) {
      e.preventDefault();
      removeAt(i);
    }
  };

  return (
    <div className="mb-5">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-sm text-fuji-text-medium">Notes</span>
        <button
          type="button"
          onClick={() => addAfter(notes.length - 1)}
          className="text-xs font-medium text-fuji-sunset-orange hover:underline"
        >
          + Add bullet
        </button>
      </div>

      {notes.length === 0 ? (
        <button
          type="button"
          onClick={() => onChange([""])}
          className="w-full rounded border border-dashed border-fuji-border px-3 py-2 text-left text-sm text-fuji-text-light hover:border-fuji-sunset-orange hover:text-fuji-text-medium"
        >
          Add a comment…
        </button>
      ) : (
        <ul className="space-y-1.5">
          {notes.map((n, i) => (
            <li key={i} className="flex items-center gap-2">
              <span className="shrink-0 text-fuji-text-light">•</span>
              <input
                ref={(el) => (inputs.current[i] = el)}
                type="text"
                value={n}
                maxLength={2000}
                onChange={(e) => update(i, e.target.value)}
                onKeyDown={(e) => onKeyDown(e, i)}
                placeholder="Comment…"
                className="flex-1 border-b border-transparent bg-transparent pb-0.5 text-sm text-fuji-text-dark focus:border-fuji-sunset-orange focus:outline-none"
              />
              <button
                type="button"
                onClick={() => removeAt(i)}
                aria-label="Remove bullet"
                className="shrink-0 text-fuji-text-light hover:text-fuji-sunset-orange"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
