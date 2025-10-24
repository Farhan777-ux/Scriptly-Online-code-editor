import React, { useEffect, useId, useRef, useState } from "react";
import { EditorState } from "@codemirror/state";
import { EditorView, keymap } from "@codemirror/view";
import { history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { defaultHighlightStyle, syntaxHighlighting, indentOnInput, bracketMatching, HighlightStyle } from "@codemirror/language";
import { tags } from "@lezer/highlight";
import { closeBrackets, closeBracketsKeymap } from "@codemirror/autocomplete";
import { javascript } from "@codemirror/lang-javascript";
import { css as cssLang } from "@codemirror/lang-css";
import { html as htmlLang } from "@codemirror/lang-html";

export default function MultiFileEditor({ label, language, files, active, onChangeFile, onAddFile, onRemoveFile, onChangeActive, onFocus }) {
  const id = useId();
  const hostRef = useRef(null);
  const viewRef = useRef(null);
  const [value, setValue] = useState(files[active]?.code || "");
  const addBtnRef = useRef(null);
  const addLockedRef = useRef(false);
  const suppressRef = useRef(false);

  useEffect(() => setValue(files[active]?.code || ""), [active, files]);
  const activeRef = useRef(active);
  useEffect(() => { activeRef.current = active; }, [active]);

  useEffect(() => {
    const langExt = language === "css" ? cssLang() : language === "html" ? htmlLang({}) : javascript();

    // Simple Emmet-like expansion on Tab for CSS selectors (very minimal)
    const emmetLite = EditorView.domEventHandlers({
      keydown: (event, view) => {
        if (event.key === "Tab" && language === "css") {
          const sel = view.state.selection.main;
          if (sel.empty) {
            const line = view.state.doc.lineAt(sel.from);
            const text = line.text.trim();
            if (/^[.#]?[a-zA-Z][\w-]*$/.test(text)) {
              event.preventDefault();
              const rule = `${text} {\n  \n}`;
              view.dispatch({ changes: { from: line.from, to: line.to, insert: rule }, selection: { anchor: line.from + text.length + 4 } });
              return true;
            }
          }
        }
        return false;
      }
    });

    const view = new EditorView({
      state: EditorState.create({
        doc: value,
        extensions: [
          history(), indentOnInput(), bracketMatching(), closeBrackets(),
          syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
          // Make all strings yellow (includes quotes) across languages
          syntaxHighlighting(HighlightStyle.define([
            { tag: [tags.string, tags.special(tags.string), tags.attributeValue], color: "#e6db74" },
            { tag: tags.tagName, color: "#569cd6" },
            { tag: [tags.paren, tags.squareBracket], color: "#c586c0" }, // () [] purple
            { tag: tags.brace, color: "#ce9178" }, // {} distinct (salmon), not white
            { tag: tags.propertyName, color: "#9cdcfe" },
            { tag: tags.className, color: "#4ec9b0" },
            { tag: tags.keyword, color: "#d19a66" },
            { tag: tags.number, color: "#b5cea8" },
            { tag: tags.color, color: "#e6db74" },
            { tag: tags.function(tags.variableName), color: "#dcdcaa" },
          ])),
          keymap.of([indentWithTab, ...historyKeymap, ...closeBracketsKeymap]),
          EditorView.lineWrapping,
          // Ensure the editor is editable (fixes cases where new tabs felt read-only)
          EditorView.editable.of(true),
          EditorView.updateListener.of((v) => {
            if (suppressRef.current) return;
            if (v.docChanged) {
              const next = v.state.doc.toString();
              setValue(next);
              onChangeFile(activeRef.current, next);
            }
          }),
          langExt,
          emmetLite,
        ]
      }),
      parent: hostRef.current
    });
    viewRef.current = view;
    return () => view.destroy();
  }, []);

  // External value sync
  useEffect(() => {
    const view = viewRef.current; if (!view) return;
    const current = view.state.doc.toString();
    if (current !== value) {
      suppressRef.current = true;
      view.dispatch({ changes: { from: 0, to: current.length, insert: value }, selection: { anchor: value.length } });
      suppressRef.current = false;
    }
  }, [value]);

  // When switching tabs, focus the editor so typing works immediately
  useEffect(() => {
    const view = viewRef.current; if (!view) return;
    view.focus();
  }, [active]);

  const format = async () => {
    const view = viewRef.current; if (!view) return;
    const current = view.state.doc.toString();
    suppressRef.current = true;
    view.dispatch({ changes: { from: 0, to: current.length, insert: "" } });
    suppressRef.current = false;
    setValue("");
    onChangeFile(activeRef.current, "");
    view.focus();
  };

  return (
    <div className="editor-pane" onFocus={onFocus}>
      <header className="editor-header">
        <div className="tabs">
          {files.map((f, i) => {
            const base = (label || '').toLowerCase() === 'javascript' ? 'js' : (label || '').toLowerCase();
            const display = (f && f.name && String(f.name).trim()) || `${base} ${i+1}`;
            return (
              <button key={f?.id || i} className={`tab ${i===active?"active":""}`} onClick={() => onChangeActive(i)}>{display} {files.length>1 && (<span className="x" onClick={(e)=>{e.stopPropagation(); onRemoveFile(i);}}>×</span>)}</button>
            );
          })}
          <button ref={addBtnRef} className="tab add" title={`New ${(label || '').toLowerCase()} file`} aria-disabled={addLockedRef.current || undefined} onClick={(e)=>{
            if (addLockedRef.current) return;
            addLockedRef.current = true;
            onAddFile();
            setTimeout(()=>{ addLockedRef.current = false; if (addBtnRef.current) addBtnRef.current.removeAttribute('aria-disabled'); }, 300);
          }}>+</button>
        </div>
        <div className="editor-meta">
          <button className="btn secondary" onClick={format} title="Format (Ctrl+Shift+F)">Format</button>
        </div>
      </header>
      <div className="editor-shell cm-shell" data-lang={language}>
        <div id={`${id}-${language}`} ref={hostRef} className="cm-host" aria-label={`${label} editor`} />
      </div>
    </div>
  );
}
