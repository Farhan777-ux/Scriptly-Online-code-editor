import React, { useEffect, useMemo, useState } from "react";

export default function CommandPalette({ isOpen, onClose, commands }) {
  const [q, setQ] = useState("");
  useEffect(() => { if (isOpen) setQ(""); }, [isOpen]);

  const list = useMemo(() => {
    const qq = q.toLowerCase();
    return commands.filter(c => c.title.toLowerCase().includes(qq));
  }, [q, commands]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;
  return (
    <div className="palette-overlay" onClick={onClose}>
      <div className="palette" onClick={(e)=>e.stopPropagation()}>
        <input autoFocus placeholder="Type a command…" value={q} onChange={(e)=>setQ(e.target.value)} />
        <div className="palette-list">
          {list.map((c,i)=> (
            <button key={i} className="palette-item" onClick={()=>{ c.run(); onClose(); }}>{c.title}</button>
          ))}
          {list.length === 0 && <div className="palette-empty">No results</div>}
        </div>
      </div>
    </div>
  );
}
