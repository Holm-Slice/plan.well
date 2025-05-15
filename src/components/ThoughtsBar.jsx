import React, { useState, useEffect } from "react";

export default function ThoughtsBar() {
  const [thoughts, setThoughts] = useState(() => {
    return localStorage.getItem("thoughts") || "";
  });

  useEffect(() => {
    localStorage.setItem("thoughts", thoughts);
  }, [thoughts]);

  return (
    <div className="fixed bottom-0 left-0 w-full bg-white shadow-md border-t border-gray-200 z-50 p-4">
      <label htmlFor="thoughts" className="block text-sm font-semibold mb-1">
        Thoughts...
      </label>
      <textarea
        id="thoughts"
        rows={3}
        className="w-full border border-gray-300 rounded-md p-2 resize-none focus:outline-none focus:ring-1 focus:ring-blue-500"
        placeholder="Reflect on your day...The good, the bad, and the ugly."
        value={thoughts}
        onChange={(e) => setThoughts(e.target.value)}
      />
    </div>
  );
}
