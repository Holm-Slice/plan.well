import React, { useEffect, useRef } from "react";
import { usePlanner } from "../state/PlannerContext";

export default function ThoughtsBar({ date = new Date() }) {
  const { thoughtsFor } = usePlanner();
  const { text: thoughts, open, setText: setThoughts, setOpen } = thoughtsFor(date);
  const barRef = useRef(null);

  /* publish the bar's height so the layout can reserve space for it */
  useEffect(() => {
    const setVar = () => {
      const h = barRef.current?.offsetHeight || 0;
      document.documentElement.style.setProperty("--thoughts-h", `${h}px`);
    };
    setVar();
    const ro = new ResizeObserver(setVar);
    if (barRef.current) ro.observe(barRef.current);
    window.addEventListener("resize", setVar);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", setVar);
    };
  }, [open]);

  return (
    <footer
      ref={barRef}
      className="fixed bottom-0 left-0 z-[9999] w-full border-t border-fuji-border bg-fuji-content-bg shadow-lg"
    >
      {/* header row: label + minimize / expand toggle */}
      <div className="flex items-center justify-between px-4 py-2">
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="flex items-center gap-2 text-sm font-semibold text-fuji-text-dark"
          aria-expanded={open}
          aria-controls="thoughts"
        >
          <span
            className={`text-fuji-text-medium transition-transform duration-200 ${
              open ? "rotate-0" : "rotate-180"
            }`}
          >
            ▾
          </span>
          Thoughts...
        </button>

        <div className="flex items-center gap-2">
          {!open && thoughts.trim() && (
            <span className="max-w-[50vw] truncate text-xs text-fuji-text-light">
              {thoughts}
            </span>
          )}
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-label={open ? "Minimize thoughts" : "Expand thoughts"}
            className="flex h-6 w-6 items-center justify-center rounded-full text-fuji-text-medium transition-colors hover:bg-fuji-sunset-orange/15 hover:text-fuji-text-dark"
          >
            {open ? "—" : "+"}
          </button>
        </div>
      </div>

      {/* expandable body */}
      {open && (
        <div className="px-4 pb-4">
          <textarea
            id="thoughts"
            rows={3}
            maxLength={20000}
            className="w-full resize-none rounded-lg border border-fuji-border bg-fuji-paper p-3 placeholder:text-fuji-text-light focus:border-transparent focus:outline-none focus:ring-2 focus:ring-fuji-sunset-orange"
            placeholder="Reflect on your day...The good, the bad, and the ugly."
            value={thoughts}
            onChange={(e) => setThoughts(e.target.value)}
          />
        </div>
      )}
    </footer>
  );
}
