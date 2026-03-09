# Agentic Copilot — Frontend

A production-quality Angular 21 chat UI for the Agentic Copilot API.

## Tech Stack
- Angular 21 (standalone components, signals, RxJS)
- Angular Material 21
- TypeScript 5.9

---

## Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Configure API base URL
Edit [`src/environments/environment.ts`](src/environments/environment.ts):
```ts
export const environment = {
  production: false,
  apiBaseUrl: 'http://localhost:8000',  // ← change this if your API runs elsewhere
};
```

### 3. Start the dev server
```bash
npm start
# or
ng serve
```

Open **http://localhost:4200** in your browser.

### 4. Production build
```bash
ng build
# Output: dist/agentic-copilot-fe/
```

---

## Project Structure

```
src/
├── environments/
│   └── environment.ts              ← API base URL config
├── app/
│   ├── core/
│   │   ├── api/
│   │   │   ├── agent-api.service.ts
│   │   │   ├── workspace-api.service.ts
│   │   │   ├── health-api.service.ts
│   │   │   └── error-mapper.ts     ← centralized HTTP error mapper
│   │   └── models/
│   │       ├── agent.model.ts
│   │       ├── workspace.model.ts
│   │       ├── upload.model.ts
│   │       └── health.model.ts
│   ├── features/
│   │   ├── workspaces/
│   │   │   └── workspace-panel.component.ts
│   │   ├── upload/
│   │   │   └── upload-panel.component.ts
│   │   └── chat/
│   │       └── chat-panel.component.ts
│   ├── shared/
│   │   └── loading-button/
│   │       └── loading-button.component.ts
│   ├── app.ts                      ← root component + header
│   ├── app.html
│   ├── app.scss
│   └── app.config.ts               ← HttpClient + Animations providers
└── styles.scss                     ← Angular Material theme + global styles
```

---

## Features

| Feature | Details |
|---|---|
| **Health indicator** | Header shows live API status, polled every 30 s |
| **Workspace panel** | List, create, and select workspaces |
| **Upload panel** | Drag-and-drop or file-picker; shows per-session upload log |
| **Chat panel** | Send queries in `agent` / `langgraph` / `multi` mode (default: multi) |
| **Execution trace** | Expandable per-response trace: step, action, observation, success |
| **Response time** | Shows elapsed ms on every assistant message |
| **Error handling** | All API errors surfaced as inline alerts + snackbar toasts |
| **Keyboard UX** | Enter to send; Shift+Enter for newline |
| **Auto-scroll** | Chat scrolls to latest message automatically |

---

## Supported File Types for Upload

`txt` · `pdf` · `docx` · `doc` · `py` · `js` · `ts` · `json` · `html` · `css` · `md` · `java` · `c` · `cpp`

---

## Test Checklist

Run through these steps to verify the full flow:

- [ ] **API health** — header indicator turns green when `GET /health` responds
- [ ] **Create workspace** — enter a name in the workspace panel, click Create; workspace appears in list and is auto-selected
- [ ] **Select workspace** — click a different workspace in the list; check icon moves to selected row
- [ ] **Upload txt** — drag or browse a `.txt` file; toast confirms success; file appears in upload log
- [ ] **Upload pdf** — repeat with a `.pdf` file
- [ ] **Upload docx** — repeat with a `.docx` file
- [ ] **Chat — multi mode** — type a question, press Enter; response appears with final answer + execution trace
- [ ] **Chat — agent mode** — switch dropdown to `agent`, send the same query; compare trace
- [ ] **Chat — langgraph mode** — switch to `langgraph`, send same query; compare trace
- [ ] **Execution trace** — click "Execution Trace" disclosure on any assistant message; verify step_number, action, observation, success are rendered
- [ ] **Error state** — stop the API, send a query; red error alert appears in chat
- [ ] **No workspace guard** — deselect workspace (refresh); Send and Upload buttons are disabled

---

## Configuring a Different API URL

All requests go through a single constant in `src/environments/environment.ts`:

```ts
export const environment = {
  production: false,
  apiBaseUrl: 'http://localhost:8000',
};
```

For production, update (or create) `src/environments/environment.prod.ts` and build with:
```bash
ng build --configuration production
```
