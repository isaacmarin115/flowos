# FlowOS – Productivity Management Platform

A full-featured productivity platform built with **React + Vite**, featuring real-time **AI task prioritization** powered by the Anthropic Claude API.

---

## Features

- **Dashboard** – KPI overview cards, category breakdown, progress tracking and AI insights
- **Task Board** – Create, edit, delete and filter tasks by category, priority, status and keyword
- **Calendar View** – Monthly calendar with tasks mapped to due dates and priority color-coding
- **AI Advisor** – Calls the Claude API in real time to analyze pending tasks, prioritize today's work and surface productivity risks

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite |
| AI Integration | Anthropic Claude API (`claude-sonnet-4-20250514`) |
| Styling | Inline styles with CSS-in-JS pattern |
| Fonts | Playfair Display + DM Sans (Google Fonts) |

---

## Getting Started

### 1. Clone the repo

```bash
git clone https://github.com/YOUR_USERNAME/flowos.git
cd flowos
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure the Anthropic API key

The app calls `https://api.anthropic.com/v1/messages` from the browser. For local development you have two options:

**Option A – Vite proxy (recommended)**

Add to `vite.config.js`:

```js
server: {
  proxy: {
    '/api': {
      target: 'https://api.anthropic.com',
      changeOrigin: true,
      rewrite: path => path.replace(/^\/api/, ''),
      headers: {
        'x-api-key': process.env.VITE_ANTHROPIC_KEY,
        'anthropic-version': '2023-06-01',
      },
    },
  },
}
```

Create a `.env` file:

```
VITE_ANTHROPIC_KEY=sk-ant-...
```

**Option B – Direct (for demos only)**

The app works as-is on platforms like Claude.ai that inject the key automatically. For production, always route through a backend.

### 4. Run

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

---

## Project Structure

```
flowos/
├── index.html
├── vite.config.js
├── package.json
└── src/
    ├── main.jsx       # React entry point
    └── App.jsx        # Full application (single-file architecture)
```

---

## Screenshots

| Dashboard | Task Board | AI Advisor |
|-----------|-----------|------------|
| Overview with KPI cards and category breakdown | Filterable task list with priority indicators | Real-time Claude-powered analysis |

---

## CV / Portfolio Note

> **"Productivity Management Platform with real-time AI task prioritization — React, RESTful API integration, data visualization dashboard."**

Key differentiators for recruiters:
- Live third-party API integration (Anthropic Claude)
- Multi-view SPA (dashboard, kanban-style list, calendar, AI panel)
- Production-grade component architecture

---

## License

MIT
