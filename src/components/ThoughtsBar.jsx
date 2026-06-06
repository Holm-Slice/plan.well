import React, { useState, useEffect } from "react";

export default function ThoughtsBar() {
  const [thoughts, setThoughts] = useState(() => {
    return localStorage.getItem("thoughts") || "";
  });

  useEffect(() => {
    localStorage.setItem("thoughts", thoughts);
  }, [thoughts]);

  return (
    <footer className="fixed bottom-0 left-0 z-[9999] w-full border-t border-fuji-border bg-fuji-content-bg p-4 mt-[10px] shadow-lg">
      <label
        htmlFor="thoughts"
        className="mb-2 block text-sm font-semibold text-fuji-text-dark"
      >
        Thoughts...
      </label>
      <textarea
        id="thoughts"
        rows={3}
        className="w-full resize-none rounded-lg border border-fuji-border bg-fuji-paper p-3 placeholder:text-fuji-text-light focus:border-transparent focus:outline-none focus:ring-2 focus:ring-fuji-sunset-orange"
        placeholder="Reflect on your day...The good, the bad, and the ugly."
        value={thoughts}
        onChange={(e) => setThoughts(e.target.value)}
      />
    </footer>
  );
}
