import React, { useEffect, useId, useRef } from "react";
import { EditorState } from "@codemirror/state";
import { EditorView, keymap } from "@codemirror/view";
import { history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { defaultHighlightStyle, syntaxHighlighting, indentOnInput, bracketMatching, HighlightStyle } from "@codemirror/language";
import { tags } from "@lezer/highlight";
import { closeBrackets, closeBracketsKeymap } from "@codemirror/autocomplete";
import { javascript } from "@codemirror/lang-javascript";
import { html as htmlLang } from "@codemirror/lang-html";
import { css as cssLang } from "@codemirror/lang-css";

export default function EditorPane({ label, language, value, onChange, placeholder }) {
  const id = useId();
  const hostRef = useRef(null);
  const viewRef = useRef(null);
  const [pos, setPos] = React.useState({ line: 1, col: 1 });

  useEffect(() => {
    const langExt = language === "html" ? htmlLang({}) : language === "css" ? cssLang() : javascript();

    // HTML auto-close tags input handler + tiny Emmet (div#id.class -> <div id="id" class="class"></div>)
    const autoCloseHtmlTags = EditorView.inputHandler.of((view, from, to, text) => {
      if (language !== "html") return false;
      if (text !== ">") return false;
      const sel = view.state.selection.main;
      if (!sel.empty) return false;
      const pos = sel.from;
      const line = view.state.doc.lineAt(pos);
      const col = pos - line.from;
      const before = line.text.slice(0, col);
      // Match an opening tag that hasn't been closed yet (ignore </ and self-closing)
      const m = before.match(/<([A-Za-z][\w:-]*)([^<>]*?)$/);
      if (!m) return false;
      if (m[0].startsWith("</") || /\/$/.test(before)) return false;
      const tag = m[1];
      view.dispatch({
        changes: { from, to, insert: ">" + `</${tag}>` },
        selection: { anchor: from + 1 }, // place caret after '>'
      });
      return true;
    });

    // Minimal Emmet expand on Tab in HTML lines (e.g., ul>li*3 not supported; only tag#id.class)
    const emmetLite = EditorView.domEventHandlers({
      keydown: (event, view) => {
        if (event.key === "Tab" && language === "html") {
          const sel = view.state.selection.main;
          if (!sel.empty) return false;
          const line = view.state.doc.lineAt(sel.from);
          const text = line.text.trim();
          const m = text.match(/^([a-zA-Z][\w-]*)(#[\w-]+)?((\.[\w-]+)*)$/);
          if (m) {
            event.preventDefault();
            const tag = m[1];
            const id = m[2] ? m[2].slice(1) : null;
            const classes = m[3] ? m[3].split('.').filter(Boolean).join(' ') : null;
            const attrs = [id ? ` id=\"${id}\"` : "", classes ? ` class=\"${classes}\"` : ""].join("");
            const html = `<${tag}${attrs}></${tag}>`;
            view.dispatch({ changes: { from: line.from, to: line.to, insert: html }, selection: { anchor: line.from + html.length - (tag.length + 3) } });
            return true;
          }
        }
        return false;
      }
    });

    const view = new EditorView({
      state: EditorState.create({
        doc: value,
        extensions: [
          history(),
          indentOnInput(),
          bracketMatching(),
          closeBrackets(),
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
          EditorView.updateListener.of((v) => {
            const sel = v.state.selection.main;
            const line = v.state.doc.lineAt(sel.from);
            setPos({ line: line.number, col: sel.from - line.from + 1 });
            if (v.docChanged) {
              onChange(v.state.doc.toString());
            }
          }),
          langExt,
          autoCloseHtmlTags,
          emmetLite,
        ],
      }),
      parent: hostRef.current,
    });
    viewRef.current = view;
    return () => view.destroy();
  }, []);

  // Keep the editor in sync when outside value changes (e.g., reset button)
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current !== value) {
      view.dispatch({
        changes: { from: 0, to: current.length, insert: value },
      });
    }
  }, [value]);

  return (
    <div className="editor-pane">
      <header className="editor-header">
        <span className="editor-label">{label}</span>
        <span className="editor-meta">Ln {pos.line}, Col {pos.col} • {value?.length ?? 0} ch</span>
        <div className="editor-meta">
          <button className="btn secondary" onClick={() => {
            const view = viewRef.current; if (!view) return;
            const current = view.state.doc.toString();
            if (current.length === 0) return;
            view.dispatch({ changes: { from: 0, to: current.length, insert: "" } });
          }} title="Clear this editor">Format</button>
        </div>
      </header>
      <div className="editor-shell cm-shell" data-lang={language}>
        <div id={`${id}-${language}`} ref={hostRef} className="cm-host" aria-label={`${label} editor`} />
        {!value && placeholder && (
          <div className="cm-placeholder" aria-hidden>{placeholder}</div>
        )}
      </div>
    </div>
  );
}
