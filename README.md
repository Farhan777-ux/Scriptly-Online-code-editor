# Code fusion — In-browser HTML/CSS/JS playground
Live Project on Vercel:https://scriptly-online-code-editor.vercel.app/

A minimalist, browser-only HTML/CSS/JS playground with three editors and a live preview. Built with React functional components and hooks. No backend, no TypeScript, no external APIs.

## Features
- Three editors: HTML, CSS, JavaScript
- Live preview in a sandboxed iframe (`srcDoc`) with a 350ms debounce
- Local persistence via `localStorage` (custom `useLocalStorage` hook)
- Light/Dark theme toggle stored in `localStorage`
- Reset to defaults
- Responsive layout (3-up editors on desktop, stacked on tablet)

## Project structure
```
/src
  components/
    EditorPane.jsx
    Navbar.jsx
    PreviewPane.jsx
  hooks/
    useLocalStorage.js
  styles/
    main.css
  App.jsx
  index.jsx
/public
  index.html
package.json
README.md
```

## Getting started (local)
1) Install dependencies
- Windows PowerShell:
  ```powershell
  cd scriptly
  npm install
  ```

2) Start the dev server
- ```powershell
  npm start
  ```
- Then open http://localhost:3000

3) Build for production
- ```powershell
  npm run build
  ```
- Outputs static files in `build/`.

## Deploy to Vercel
Option A — Import Git repository
1) Push this project to a Git provider (GitHub/GitLab/Bitbucket).
2) In Vercel dashboard, “Add New Project” → “Import Git Repository”.
3) Framework Preset: Create React App (or “Other”); Build Command: `npm run build`; Output: `build`.
4) Deploy.

Option B — Vercel CLI (optional)
```bash
npm i -g vercel
vercel login
vercel
```
- On first deploy, set Build Command to `npm run build` and Output Directory to `build`.

## Key React hooks used
- useState: manages code values, theme, and debounced srcDoc.
- useEffect: applies theme to the document root; debounces preview updates.
- useMemo: composes the `srcDoc` HTML only when HTML/CSS/JS change.
- Custom hook (`useLocalStorage`): state persistence with `localStorage`, including error handling and function-updater support.

## Notes on isolation and safety
- The preview uses `iframe sandbox="allow-scripts"` with `srcDoc`, so user JS cannot access the parent app’s JS context. This mirrors how embedded playgrounds isolate user code.

## Reset defaults
- Click “Reset” in the navbar to restore default HTML/CSS/JS and overwrite saved values in `localStorage`.

## Sample commit history (illustrative)
- feat: bootstrap CRA app and base layout
- feat: add EditorPane components and basic styles
- feat: implement PreviewPane with sandboxed iframe
- feat: debounce preview updates with useEffect
- feat: persist editors via useLocalStorage hook
- feat: add navbar, theme toggle, and reset button
- style: refine spacing, colors, and focus states
- docs: add README with usage and deployment
