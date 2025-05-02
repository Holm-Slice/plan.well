import React from "react";
import { Link, useLocation } from "react-router-dom";

export default function NavBar() {
  const { pathname } = useLocation();

  return (
    <nav className="bg-white sticky top-0 z-50 shadow px-4 py-2 flex flex-wrap items-center justify-between border-b border-gray-200">
      <div className="text-lg font-bold">Planner</div>
      <div className="flex gap-4 flex-wrap text-sm sm:text-base">
        {["/day", "/week", "/month"].map((route) => (
          <Link
            key={route}
            to={route}
            className={`font-medium ${
              pathname === route
                ? "text-blue-600 underline"
                : "text-gray-600 hover:text-blue-600"
            }`}
          >
            {route.replace("/", "").toUpperCase()}
          </Link>
        ))}
      </div>
    </nav>
  );
}
// This component is a navigation bar that contains links to different views of a planner application. The links are styled to indicate the current active route, and they change color on hover. The component uses React Router's Link component for navigation.
// The navigation bar is sticky, meaning it will stay at the top of the page when scrolling. It also has a shadow effect and a border at the bottom for better visibility.
// The links are dynamically generated from an array of routes, making it easy to add or remove links in the future. The text of each link is derived from the route itself, replacing the leading slash with an empty string and converting it to uppercase.
// The component uses the useLocation hook from React Router to determine the current pathname, which is used to apply the active link styling.
