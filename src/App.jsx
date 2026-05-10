import React, { useEffect, useMemo, useState } from "react";
import Navbar from "./components/Navbar.jsx";
import MultiFileEditor from "./components/MultiFileEditor.jsx";
import PreviewPane from "./components/PreviewPane.jsx";
import Footer from "./components/Footer.jsx";
import useLocalStorage from "./hooks/useLocalStorage";
import CommandPalette from "./components/CommandPalette.jsx";

// Default snippets: body-only HTML; global CSS and JS, just like typical playgrounds.
const DEFAULT_HTML = `\n<div class=\"container\">\n  <h1>Code fusion</h1>\n  <p>Start typing in the editors above. The preview updates automatically.</p>\n  <button id=\"btn\">Click me</button>\n</div>`;

const DEFAULT_CSS = `:root {\n  --accent: #4f46e5;\n}\nbody {\n  font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Ubuntu, Cantarell, Noto Sans, Arial, \"Apple Color Emoji\", \"Segoe UI Emoji\";\n  margin: 0;\n}\n.container {\n  padding: 2rem;\n}\n#btn {\n  background: var(--accent);\n  color: white;\n  border: 0;\n  padding: 0.6rem 1rem;\n  border-radius: 0.5rem;\n}`;

const DEFAULT_JS = `const btn = document.getElementById('btn');\nif (btn) {\n  btn.addEventListener('click', () => {\n    alert('Hello from Code fusion!');\n  });\n}`;

export default function App() {
  // Persist user code locally so refreshes don't lose work.
  const [htmlFiles, setHtmlFiles] = useLocalStorage("scriptly_html_files", [{ id: "html-1", name: "html 1", code: DEFAULT_HTML }]);
  const [htmlActive, setHtmlActive] = useState(0);
  const [cssFiles, setCssFiles] = useLocalStorage("scriptly_css_files", [{ id: "css-1", name: "css 1", code: DEFAULT_CSS }]);
  const [cssActive, setCssActive] = useState(0);
  const [jsFiles, setJsFiles] = useLocalStorage("scriptly_js_files", [{ id: "js-1", name: "js 1", code: DEFAULT_JS }]);
  const [jsActive, setJsActive] = useState(0);


  // Theme persists across sessions and is applied via a data attribute, which
  // lets CSS variables control colors without repainting components manually.
  const [theme, setTheme] = useLocalStorage("scriptly_theme", "light");
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  // srcDoc is recomputed only when inputs change; this avoids rebuilding the
  // iframe document on unrelated renders.
  // Preview one group at a time based on the last-focused pane's active index.
  // Group i shows: HTML[i] + CSS[i] + JS[i]. This ensures CSS/JS 1 targets HTML 1, CSS/JS 2 targets HTML 2, etc.
  const [lastFocus, setLastFocus] = useState('html');
  const [groupIndex, setGroupIndex] = useState(0);

  useEffect(() => { if (lastFocus === 'html') setGroupIndex(Math.min(htmlActive, Math.max(0, htmlFiles.length-1))); }, [htmlActive, htmlFiles.length, lastFocus]);
  useEffect(() => { if (lastFocus === 'css') setGroupIndex(Math.min(cssActive, Math.max(0, cssFiles.length-1))); }, [cssActive, cssFiles.length, lastFocus]);
  useEffect(() => { if (lastFocus === 'js') setGroupIndex(Math.min(jsActive, Math.max(0, jsFiles.length-1))); }, [jsActive, jsFiles.length, lastFocus]);

  const srcDoc = useMemo(() => {
    const maxLen = Math.max(htmlFiles.length, cssFiles.length, jsFiles.length);
    const k = Math.max(0, Math.min(groupIndex, Math.max(0, maxLen - 1)));
    const css = (cssFiles[k]?.code) || "";
    const js = (jsFiles[k]?.code) || "";
    const html = (htmlFiles[k]?.code) || "";
    const baseCss = `html{scrollbar-gutter:stable;overflow-y:scroll;} body{min-height:100vh;}`;
    return `<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n<meta charset=\"UTF-8\" />\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\" />\n<style>${baseCss}\n${css}\n</style>\n</head>\n<body>\n${html}\n<script>\ntry {\n${js}\n} catch (e) {\n  const pre = document.createElement('pre');\n  pre.style.color = 'crimson';\n  pre.textContent = 'Runtime error: ' + e.message;\n  document.body.appendChild(pre);\n  console.error(e);\n}\n</script>\n</body>\n</html>`;
  }, [groupIndex, htmlFiles, cssFiles, jsFiles]);

  // Debounce the srcDoc we feed to the iframe, so typing feels snappy yet
  // preview remains "live". This guards against updating the iframe on every keystroke.
  const [debouncedSrcDoc, setDebouncedSrcDoc] = useState(srcDoc);
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSrcDoc(srcDoc), 350);
    return () => clearTimeout(t);
  }, [srcDoc]);

  // Editor column widths (resizable)
  const [cols, setCols] = useState([33.333, 33.333, 33.334]);
  
  // Helpers for consistent naming and double-add guard
  const nextDisplayName = (arr, base) => {
    // compute the smallest missing index starting at 1 (labels like 'base 1')
    const re = new RegExp(`^${base} (\\d+)$`, "i");
    const nums = new Set(
      arr.map((f) => {
        const m = re.exec(String(f.name || ""));
        return m ? parseInt(m[1], 10) : null;
      }).filter((n) => n !== null)
    );
    let i = 1; while (nums.has(i)) i++;
    return `${base} ${i}`;
  };
  const addLocks = { html: React.useRef(false), css: React.useRef(false), js: React.useRef(false) };
  const lastAddAt = { html: React.useRef(0), css: React.useRef(0), js: React.useRef(0) };
  const startDrag = (i, isVertical=false) => (e) => {
    e.preventDefault();
    const startX = e.clientX; const startY = e.clientY; const start = [...cols];
    const onMove = (ev) => {
      if (window.innerWidth < 1100) return; // stacked; ignore horizontal resize
      const dx = ev.clientX - startX;
      const total = document.querySelector('.editors').clientWidth;
      const deltaPct = (dx/total)*100;
      let a = start[0], b = start[1], c = start[2];
      const min = 15;
      if (i === 0) {
        a = Math.max(min, Math.min(100 - c - min, start[0] + deltaPct));
        b = 100 - c - a;
      } else if (i === 1) {
        b = Math.max(min, Math.min(100 - a - min, start[1] + deltaPct));
        c = 100 - a - b;
      }
      setCols([a, b, c]);
    };
    const onUp = () => { window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp); };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const handleReset = () => {
    setHtmlFiles([{ id: "html-1", name: "html 1", code: DEFAULT_HTML }]);
    setCssFiles([{ id: "css-1", name: "css 1", code: DEFAULT_CSS }]);
    setJsFiles([{ id: "js-1", name: "js 1", code: DEFAULT_JS }]);
    setHtmlActive(0); setCssActive(0); setJsActive(0);
  };

  // Reset buffering state + animated delay before clearing
  const [resetting, setResetting] = useState(false);
  const handleResetAnimated = () => {
    if (resetting) return;
    const prefersReduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const duration = prefersReduce ? 200 : 900;
    setResetting(true);
    window.setTimeout(() => {
      handleReset();
      setResetting(false);
    }, duration);
  };
  useEffect(() => {
    document.body.style.overflow = resetting ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [resetting]);

  // Code font-size zoom
  const [codeSize, setCodeSize] = useLocalStorage("scriptly_code_size", 1.0);
  useEffect(() => {
    document.documentElement.style.setProperty("--code-size", `${codeSize}rem`);
  }, [codeSize]);
  // Theme ripple animation state
  const [overlay, setOverlay] = useState(null);
  const [animate, setAnimate] = useState(false);

  const handleToggleTheme = (e) => {
    const prefersReduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const next = theme === "light" ? "dark" : "light";

    if (prefersReduce) {
      const root = document.documentElement;
      root.classList.add("theme-smooth");
      requestAnimationFrame(() => {
        setTheme(next);
        setTimeout(() => root.classList.remove("theme-smooth"), 300);
      });
      return;
    }

    const { clientX, clientY } = e || { clientX: window.innerWidth / 2, clientY: window.innerHeight / 2 };
    setOverlay({ x: clientX, y: clientY, theme: next });
    requestAnimationFrame(() => setAnimate(true));

    setTimeout(() => {
      setTheme(next);
      setAnimate(false);
      setOverlay(null);
    }, 440);
  };

  // Command palette
  const [paletteOpen, setPaletteOpen] = useState(false);
  useEffect(() => {
    const onKey = (e) => {
      const metaK = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k';
      const fmt = (e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'f';
      const zoomIn = (e.ctrlKey || e.metaKey) && (e.key === '=' || e.key === '+');
      const zoomOut = (e.ctrlKey || e.metaKey) && e.key === '-';
      if (metaK) { e.preventDefault(); setPaletteOpen((v)=>!v); }
      if (fmt) { e.preventDefault();
        (async () => {
          const { formatCodeAsync } = await import("./utils/format");
          const newHtml = await Promise.all(htmlFiles.map(async f => ({...f, code: await formatCodeAsync(f.code,'html')})));
          const newCss = await Promise.all(cssFiles.map(async f => ({...f, code: await formatCodeAsync(f.code,'css')})));
          const newJs = await Promise.all(jsFiles.map(async f => ({...f, code: await formatCodeAsync(f.code,'javascript')})));
          setHtmlFiles(newHtml); setCssFiles(newCss); setJsFiles(newJs);
        })();
      }
      if (zoomIn) { e.preventDefault(); setCodeSize((s)=>Math.min(2.0, +(s+0.1).toFixed(2))); }
      if (zoomOut) { e.preventDefault(); setCodeSize((s)=>Math.max(0.6, +(s-0.1).toFixed(2))); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [htmlFiles, cssFiles, jsFiles]);

  const commands = [
    { title: 'Format all files', run: async () => {
      const { formatCodeAsync } = await import("./utils/format");
      const newHtml = await Promise.all(htmlFiles.map(async f => ({...f, code: await formatCodeAsync(f.code,'html')})));
      const newCss = await Promise.all(cssFiles.map(async f => ({...f, code: await formatCodeAsync(f.code,'css')})));
      const newJs = await Promise.all(jsFiles.map(async f => ({...f, code: await formatCodeAsync(f.code,'javascript')})));
      setHtmlFiles(newHtml); setCssFiles(newCss); setJsFiles(newJs);
    }},
    { title: 'New CSS file', run: () => setCssFiles([...cssFiles, { id: `style${cssFiles.length+1}.css`, name: `style${cssFiles.length+1}.css`, code: '' }]) },
    { title: 'New JS file', run: () => setJsFiles([...jsFiles, { id: `script${jsFiles.length+1}.js`, name: `script${jsFiles.length+1}.js`, code: '' }]) },
    { title: 'Toggle theme', run: () => setTheme((t)=> t==='light'?'dark':'light') },
    { title: 'Reset project', run: () => handleResetAnimated() },
    { title: 'Zoom in code', run: () => setCodeSize((s)=>Math.min(2.0, +(s+0.1).toFixed(2))) },
    { title: 'Zoom out code', run: () => setCodeSize((s)=>Math.max(0.6, +(s-0.1).toFixed(2))) },
  ];

  return (
    <div className="app-root">
      <Navbar
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onReset={handleResetAnimated}
        resetting={resetting}
      />

      <main className="workspace">
        <section className="editors" aria-label="Code editors">
          <div className="editor-col">
            <MultiFileEditor
              label="HTML"
              language="html"
              files={htmlFiles}
              active={htmlActive}
              onFocus={()=>{ setLastFocus('html'); setGroupIndex(htmlActive); }}
              onChangeFile={(i, code)=>{ setHtmlFiles((arr)=>{ const next=[...arr]; next[i]={...next[i], code}; return next; }); }}
              onAddFile={()=>{
                const now = Date.now();
                setHtmlFiles((arr)=>{ 
                  const id = `html-${now}-${Math.random().toString(36).slice(2,7)}`;
                  const next = [...arr, { id, name: nextDisplayName(arr,'html'), code: "" }];
                  setHtmlActive(next.length - 1);
                  return next.map((f,i)=> ({...f, name: `html ${i+1}`}));
                });
              }}
              onRemoveFile={(i)=>{ setHtmlFiles((arr)=>{ const next=arr.filter((_,idx)=>idx!==i); setHtmlActive((prev)=> Math.max(0, prev - (i<=prev?1:0))); return next; }); }}
              onChangeActive={setHtmlActive}
            />
          </div>
          <div className="editor-col">
            <MultiFileEditor
              label="CSS"
              language="css"
              files={cssFiles}
              active={cssActive}
              onFocus={()=>{ setLastFocus('css'); setGroupIndex(cssActive); }}
              onChangeFile={(i, code)=>{ setCssFiles((arr)=>{ const next=[...arr]; next[i]={...next[i], code}; return next; }); }}
              onAddFile={()=>{
                const now = Date.now();
                setCssFiles((arr)=>{ 
                  const id = `css-${now}-${Math.random().toString(36).slice(2,7)}`;
                  const next = [...arr, { id, name: nextDisplayName(arr,'css'), code: "" }];
                  setCssActive(next.length - 1);
                  return next.map((f,i)=> ({...f, name: `css ${i+1}`}));
                });
              }}
              onRemoveFile={(i)=>{ setCssFiles((arr)=>{ const next=arr.filter((_,idx)=>idx!==i); setCssActive((prev)=> Math.max(0, prev - (i<=prev?1:0))); return next; }); }}
              onChangeActive={setCssActive}
            />
          </div>
          <div className="editor-col">
            <MultiFileEditor
              label="JavaScript"
              language="javascript"
              files={jsFiles}
              active={jsActive}
              onFocus={()=>{ setLastFocus('js'); setGroupIndex(jsActive); }}
              onChangeFile={(i, code)=>{ setJsFiles((arr)=>{ const next=[...arr]; next[i]={...next[i], code}; return next; }); }}
              onAddFile={()=>{
                const now = Date.now();
                setJsFiles((arr)=>{ 
                  const id = `js-${now}-${Math.random().toString(36).slice(2,7)}`;
                  const next = [...arr, { id, name: nextDisplayName(arr,'js'), code: "" }];
                  setJsActive(next.length - 1);
                  return next.map((f,i)=> ({...f, name: `js ${i+1}`}));
                });
              }}
              onRemoveFile={(i)=>{ setJsFiles((arr)=>{ const next=arr.filter((_,idx)=>idx!==i); setJsActive((prev)=> Math.max(0, prev - (i<=prev?1:0))); return next; }); }}
              onChangeActive={setJsActive}
            />
          </div>
        </section>

        <section className="preview" aria-label="Live preview">
          <PreviewPane srcDoc={debouncedSrcDoc} />
        </section>
      </main>
      <Footer />

      <CommandPalette isOpen={paletteOpen} onClose={()=>setPaletteOpen(false)} commands={commands} />

      {overlay && (
        <div
          className={`theme-ripple ${animate ? "animate" : ""}`}
          data-theme={overlay.theme}
          style={{ "--x": `${overlay.x}px`, "--y": `${overlay.y}px` }}
        />
      )}

      <div className={`reset-overlay ${resetting ? "show" : ""}`} role="status" aria-label="Resetting">
        <div className="reset-box">
          {resetting && <div className="reset-spinner" />}
          <div className="reset-label">Resetting…</div>
          <div className="reset-progress" aria-hidden="true"><div className="bar" /></div>
        </div>
      </div>
    </div>
  );
}
