import React, { forwardRef } from "react";
import { useAuth } from "../state/AuthContext";
import { usePlanner } from "../state/PlannerContext";

const SAVE_LABELS = {
  saved: "Saved",
  saving: "Saving…",
  offline: "Not saved. Retrying…",
  rejected: "Some changes couldn’t be saved",
  "signed-out": "Not saved. Please log in again",
};

const Header = forwardRef(function Header(
  { currentTime, temperature, selectedDate, onToggleSidebar, view, setView },
  ref,
) {
  const { user, logout } = useAuth();
  const { saveStatus } = usePlanner();
  const saveOk = saveStatus === "saved" || saveStatus === "saving";

  return (
    <header
      ref={ref} /* <── ref now attached  */
      className="sticky top-0 z-50 bg-fuji-content-bg border-b border-fuji-border" /* Updated classes */
    >
      <div className="flex items-center justify-between px-4 py-3 md:py-4">
        <span className="block md:hidden w-6" />

        <div className="flex flex-col items-center flex-1">
          <h1 className="text-lg md:text-xl font-semibold text-center">
            {selectedDate.toLocaleDateString(undefined, {
              weekday: "long",
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </h1>
          <span className="text-sm text-fuji-text-medium font-medium">
            {" "}
            {/* Updated text color */}
            {currentTime} | {temperature}°
          </span>
          <span
            role="status"
            className={`text-xs ${saveOk ? "text-fuji-text-light" : "text-fuji-pagoda-red"}`}
          >
            {SAVE_LABELS[saveStatus]}
          </span>

          {/* View selectors — centered under the current info */}
          {view && setView && (
            <div className="mt-2 grid w-full max-w-xs grid-cols-3 gap-2">
              <button
                onClick={() => setView("day")}
                className={`hobo-tab justify-self-center ${
                  view === "day" ? "hobo-tab--active" : ""
                }`}
              >
                Day
              </button>
              <button
                onClick={() => setView("week")}
                className={`hobo-tab justify-self-center ${
                  view === "week" ? "hobo-tab--active" : ""
                }`}
              >
                Week
              </button>
              <button
                onClick={() => setView("month")}
                className={`hobo-tab justify-self-center ${
                  view === "month" ? "hobo-tab--active" : ""
                }`}
              >
                Month
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-3">
          {user && (
            <button
              onClick={logout}
              className="hidden md:block text-xs text-fuji-text-medium hover:text-fuji-sunset-orange hover:underline"
              title={`Log out (${user.email})`}
            >
              Log out
            </button>
          )}
          <button
            onClick={onToggleSidebar}
            className="block md:hidden text-2xl text-fuji-sunset-orange w-6 text-right" /* Updated text color */
            title="Open sidebar"
          >
            ☰
          </button>
        </div>
      </div>
    </header>
  );
});

export default Header;
