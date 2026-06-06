import React from "react";

export default function SpotifyPlayer() {
  return (
    <div className="relative">
      {" "}
      {/* Added relative positioning for potential pseudo-elements for light effect */}
      <iframe
        className="w-full h-52 rounded-lg" // Existing classes
        loading="lazy"
        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
        src="https://open.spotify.com/embed/playlist/37i9dQZF1DXcBWIGoYBM5M?utm_source=generator"
      />
      {/* Placeholder for light effect - will be styled with CSS */}
      <div className="spotify-grow-light"></div>
    </div>
  );
}
