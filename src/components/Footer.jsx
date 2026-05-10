import React from "react";

export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="footer" role="contentinfo">
      <div className="footer-inner">
        <div className="footer-brand">
          <span className="footer-logo" aria-hidden="true">{"</>"}</span>
          <span className="footer-title">Code fusion</span>
        </div>
        <div className="footer-meta">
          <span>© {year} Code fusion</span>
          <span className="dot" aria-hidden="true">•</span>
          <span>All in-browser. No servers.</span>
        </div>
      </div>
    </footer>
  );
}
