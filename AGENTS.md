# Cursor_Coding_Class

## Cursor Cloud specific instructions

This repository is a coding-class project. The `main` branch currently contains only this
documentation and `README.md`; the actual application ("Study Quest", a gamified study
companion) is a **static front-end** built with plain HTML/CSS/JS (`index.html`,
`style.css`, `script.js`) and lives on feature branches.

### Nature of the codebase

- No package manager, build step, bundler, or backend. It is a pure static site.
- No dependencies are installed from a manifest; the update script is intentionally a no-op.
- The only external references are Google Fonts loaded from a CDN at runtime, so first paint
  needs network access but the app itself works offline apart from font styling.

### Running the app (development)

Serve the directory that contains `index.html` with any static file server, e.g.:

```
python3 -m http.server 8080
```

Then open `http://localhost:8080/`. `python3` and `node` (v22) are both available in the VM.
State (quests, XP, timer) is persisted in the browser via `localStorage` under the
`studyQuestState` key — clear site data to reset.

### Lint / test / build

There is no configured linter, automated test suite, or build command in this repo. "Testing"
means loading the page in a browser and exercising the UI (add a quest, complete it to gain
XP, start the focus timer).
