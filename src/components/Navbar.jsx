import React from "react";

export default function Navbar({ theme, onToggleTheme, onReset, resetting = false }) {
  return (
    <header className="navbar">
      <div className="brand" aria-label="Code fusion">
        <svg className="logo" width="28" height="28" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M8 5L3 10l5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M16 5l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M12 4v12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="title">Code fusion</span>
      </div>
      <div className="spacer" />
      <div className="actions">
        <button className="btn secondary" onClick={onReset} title="Reset editors to defaults" disabled={resetting} aria-busy={resetting || undefined}>
          {resetting ? "Resetting…" : "Reset"}
        </button>
        <button
          className="btn"
          onClick={onToggleTheme}
          aria-pressed={theme === "dark"}
          title="Toggle light/dark theme"
        >
          {theme === "dark" ? "Light" : "Dark"} mode
        </button>
      </div>
    </header>
  );
}
