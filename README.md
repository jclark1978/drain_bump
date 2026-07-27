# MindBrain

A self-contained, installable mind-mapping web app inspired by
[TheBrain](https://www.thebrain.com/) — a near-infinite canvas where you drop
ideas and connect them as **parents**, **children**, and **jumps** (free
lateral associations), with a focus mode that recenters and auto-arranges
each idea's direct family as you navigate.

Everything runs entirely in the browser. There is no backend and no
database — all data lives in the browser's `localStorage`, and maps can be
exported/imported as JSON files for backup or transfer between devices.

## Features

- **Infinite canvas** — pan by dragging the background, zoom with the
  scroll wheel/pinch or the on-screen +/− controls.
- **Parent / child / jump links** — a node can have multiple parents (it's
  a DAG, not a strict tree), any number of children, and any number of
  non-hierarchical "jump" links to related ideas elsewhere in the map.
- **Focus mode** — double-click a node (or search for it) to make it the
  focus: the view recenters on it, and (optionally) its direct family is
  auto-arranged around it — parents above, children below, jumps to the
  sides — like TheBrain's "plex" view.
- **Freeform drag** — every node can also just be dragged anywhere, for a
  plain whiteboard-style layout when you don't want auto-arrangement.
- **Multiple brains** — keep several independent mind maps ("sibling"
  brains) side by side and switch between them from the sidebar.
- **Search**, **undo/redo**, **inline rename**, per-node **color**, and
  **JSON export/import** for backup or sharing a map.
- **Installable PWA** — works offline once loaded, and can be "installed"
  to your home screen or desktop like a native app.

## Getting started (development)

```bash
npm install
npm run dev
```

Then open the printed `http://localhost:5173` URL.

## Building for production

```bash
npm run build
```

This produces a fully static `dist/` folder (HTML, JS, CSS, a web app
manifest, and a service worker for offline support). There is nothing to
configure — the build uses relative asset paths, so `dist/` can be hosted
from any path on any static host.

To try the production build locally:

```bash
npm run preview
```

## Hosting

`dist/` is a plain static site. Any of the following work:

- **Any static file host / CDN**: Netlify, Vercel, Cloudflare Pages, GitHub
  Pages, S3 + CloudFront, etc. — just point it at the `dist/` folder.
- **Your own server**: copy `dist/` to any web server (nginx, Caddy,
  `python -m http.server`, ...) — no server-side logic is required.
- **A subfolder**: because asset paths are relative, `dist/` also works
  fine when served from a subpath (e.g. `example.com/mindbrain/`).

Since all data is stored in the browser, hosting is stateless — there's no
database to provision or back up on the server side. Users should use the
export feature periodically if they want an off-browser backup of a map.

## Basic usage

- **Double-click empty canvas** to drop a new, free-floating idea.
- **Click a node** to select it and reveal its action bar (rename, add
  child/parent, link a jump, delete).
- **Double-click a node** to focus/navigate to it.
- **Drag a node** to reposition it manually.
- **Double-click a connector line** to remove that link.
- Use the **☰** button to open the sidebar and manage multiple brains.
- `Ctrl/Cmd+Z` / `Ctrl/Cmd+Shift+Z` to undo/redo, `Delete`/`Backspace` to
  remove the selected idea.
