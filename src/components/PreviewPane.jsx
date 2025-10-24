import React from "react";

// The preview runs in an isolated iframe using srcDoc so we never eval in the
// main app context. We allow scripts and modals so alerts work, but keep other
// powers restricted for safety.
export default function PreviewPane({ srcDoc }) {
  return (
    <div className="preview-pane">
      <iframe
        title="Live preview"
        className="preview-frame"
        sandbox="allow-scripts allow-modals"
        scrolling="yes"
        srcDoc={srcDoc}
      />
    </div>
  );
}
