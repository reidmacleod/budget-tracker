# Budget Tracker

A full-stack personal budget tracker with a dark-themed React frontend and a Node.js + SQLite backend.

## Features

- **Dashboard** — monthly summary cards, spending donut chart, income vs expenses bar chart, recent transactions
- **Transactions** — full list with filtering, search, sort, add/edit/delete
- **Categories** — default + custom categories with icons and colors
- **Budget Goals** — per-category monthly limits with progress bars (green/yellow/red)
- **Reports** — monthly breakdown, year-to-date, 6-month comparison chart, CSV export

## Prerequisites

- **Node.js** v18 or higher
- **npm** v9 or higher
- **Windows only:** `better-sqlite3` requires native compilation. If `npm install` fails with a node-gyp error, install the [Visual Studio Build Tools](https://visualstudio.microsoft.com/downloads/#build-tools-for-visual-studio-2022) with "Desktop development with C++" and Python 3.x, then retry.

## Setup & Run

### 1. Install & seed the backend

```bash
cd "budget-tracker/server"
npm install
node seed.js
```

This creates `budget.db` with 3 months of sample data (Jan–Mar 2026).

### 2. Start the backend server

```bash
node server.js
# or for auto-restart on file changes:
npm run dev
```

Server runs on **http://localhost:3001**

### 3. Install & start the frontend (new terminal)

```bash
cd "budget-tracker/client"
npm install
npm run dev
```

Frontend runs on **http://localhost:5173**

### 4. Open the app

Navigate to **http://localhost:5173** in your browser.

## Project Structure

```
budget-tracker/
├── server/
│   ├── db.js              # SQLite schema + default categories
│   ├── server.js          # Express app
│   ├── seed.js            # Sample data (run once)
│   └── routes/
│       ├── transactions.js
│       ├── categories.js
│       ├── goals.js
│       └── reports.js
└── client/
    ├── vite.config.js     # Proxies /api → localhost:3001
    └── src/
        ├── api.js         # All API calls
        ├── pages/         # Dashboard, Transactions, Categories, Goals, Reports
        └── components/    # Navbar, TransactionModal, ConfirmModal
```

## Database

SQLite database file is created at `server/budget.db`. To reset to sample data:

```bash
cd server
node seed.js
```

To wipe everything and start fresh, delete `server/budget.db` and restart the server (schema re-creates on startup, then run seed again).

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | /api/dashboard | All dashboard stats |
| GET/POST | /api/transactions | List / create |
| GET | /api/transactions/summary | Monthly totals + 6-month history |
| GET/PUT/DELETE | /api/transactions/:id | Read / update / delete |
| GET/POST | /api/categories | List / create |
| PUT/DELETE | /api/categories/:id | Update / delete |
| GET/POST | /api/goals | List / upsert goals |
| PUT/DELETE | /api/goals/:id | Update / delete goal |
| GET | /api/reports/monthly | Category breakdown for a month |
| GET | /api/reports/ytd | Year-to-date summary |
| GET | /api/reports/comparison | 6-month income vs expense |
| GET | /api/reports/top-categories | Ranked spending |
| GET | /api/reports/export | CSV download |
