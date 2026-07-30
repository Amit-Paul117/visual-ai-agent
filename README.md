# 👁️ Visual AI Agent

A Chrome Extension that monitors your browsing activity in real time, captures periodic screenshots, classifies the sites you visit using a lightweight rule-based AI classifier, and visualizes everything on a modern analytics dashboard.

Built with **Manifest V3**, **Node.js / Express**, **MongoDB Atlas**, and **Bootstrap 5** — no React, no Tailwind, no unnecessary dependencies.

---

## ✨ Features

### Chrome Extension
- Glassmorphism popup UI with live status indicator
- One-click Start / Stop monitoring
- Current website card with live category badge
- Quick session stats (activities, screenshots, duration)

### Browser Monitoring
- Tracks active tab, URL changes, tab switches, and window focus changes
- Captures page title and timestamp for every event
- Streams events to the backend automatically

### Screenshot Capture
- Captures the visible tab every 30 seconds via `chrome.tabs.captureVisibleTab()`
- Screenshots are tagged with URL, category, and timestamp

### Visual AI Classification
- Lightweight rule-based classifier (domain + keyword heuristics)
- Categories: `Coding`, `Learning`, `Shopping`, `Entertainment`, `Communication`, `Professional`, `Other`
- Every classification includes a confidence score

### Backend REST API
- `POST /api/activity` — record a browsing event
- `POST /api/screenshot` — store a captured screenshot
- `GET /api/activities` — list/search activities (pagination + filters)
- `GET /api/screenshots` — list recent screenshots
- `GET /api/stats` — aggregated analytics for the dashboard

### Analytics Dashboard
- Overview cards: monitoring status, activities today, screenshots, session duration
- Most visited website widget
- Activity timeline (latest 10 events)
- Current monitoring card + session statistics
- Category analytics grid
- Search by website, title, category, or URL
- Export activities as JSON or CSV
- Recent screenshot gallery
- Friendly empty states throughout

---

## 🏗️ Architecture Diagram

```
┌─────────────────────────┐        ┌──────────────────────────┐        ┌───────────────────────┐
│   Chrome Extension       │        │      Backend API          │        │     MongoDB Atlas      │
│   (Manifest V3)          │  HTTP  │   (Node.js + Express)     │  ODM   │                        │
│                           │──────▶ │                            │──────▶ │  Activities collection │
│  • popup.html/js/css     │        │  routes/  controllers/    │        │  Screenshots collection│
│  • background.js         │        │  models/  middleware/     │        │                        │
│  • classifier.js         │        │  utils/classifier.js      │        │                        │
└─────────────────────────┘        └──────────────┬─────────────┘        └───────────────────────┘
                                                     │
                                                     │ serves static files
                                                     ▼
                                     ┌──────────────────────────┐
                                     │   Analytics Dashboard     │
                                     │  (HTML + Bootstrap 5 + JS)│
                                     │  http://localhost:5000    │
                                     └──────────────────────────┘
```

---

## 📁 Folder Structure

```
visual-ai-agent/
├── chrome-extension/
│   ├── manifest.json
│   ├── background.js        # service worker: monitoring, screenshots, alarms
│   ├── classifier.js         # rule-based AI classifier (client-side)
│   ├── popup.html
│   ├── popup.css
│   ├── popup.js
│   └── icons/
│       ├── icon16.png
│       ├── icon48.png
│       └── icon128.png
│
├── backend/
│   ├── server.js
│   ├── package.json
│   ├── .env.example
│   ├── config/
│   │   └── db.js
│   ├── models/
│   │   ├── Activity.js
│   │   └── Screenshot.js
│   ├── controllers/
│   │   ├── activityController.js
│   │   ├── screenshotController.js
│   │   └── statsController.js
│   ├── routes/
│   │   ├── activityRoutes.js
│   │   ├── screenshotRoutes.js
│   │   └── statsRoutes.js
│   ├── middleware/
│   │   └── errorHandler.js
│   └── utils/
│       └── classifier.js     # server-side classifier fallback
│
├── dashboard/
│   ├── index.html
│   ├── css/style.css
│   └── js/app.js
│
└── README.md
```

---

## 🚀 Installation

### Prerequisites
- Node.js 18+
- npm
- A free [MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register) cluster
- Google Chrome

### 1. Clone / download the project

```bash
cd visual-ai-agent
```

### 2. Backend setup

```bash
cd backend
npm install
cp .env.example .env
```

Edit `.env` and paste your MongoDB Atlas connection string:

```
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/visual-ai-agent?retryWrites=true&w=majority
CORS_ORIGIN=*
```

Start the server:

```bash
npm start
# or, with auto-reload during development:
npm run dev
```

The API and dashboard are now available at **http://localhost:5000**.

### 3. Load the Chrome Extension

1. Open Chrome and go to `chrome://extensions`
2. Enable **Developer mode** (top-right toggle)
3. Click **Load unpacked**
4. Select the `chrome-extension/` folder
5. Pin the "Visual AI Agent" icon to your toolbar

### 4. Start monitoring

Click the extension icon → **Start Monitoring**. Browse normally, then open the dashboard at `http://localhost:5000` to watch your activity populate in real time.

---

## 🗄️ MongoDB Configuration

1. Create a free cluster at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register)
2. Under **Database Access**, create a user with a username/password
3. Under **Network Access**, add your current IP (or `0.0.0.0/0` for local development)
4. Click **Connect → Drivers** and copy the connection string
5. Replace `<username>`, `<password>`, and add a database name (e.g. `visual-ai-agent`) to the string
6. Paste it into `backend/.env` as `MONGODB_URI`

The two collections (`activities`, `screenshots`) are created automatically by Mongoose on first write — no manual schema setup needed.

---

## 🔌 API Endpoints

| Method | Endpoint            | Description                                   |
|--------|----------------------|------------------------------------------------|
| POST   | `/api/activity`      | Record a browser activity event                |
| GET    | `/api/activities`    | List activities (`search`, `category`, `page`, `limit` query params) |
| POST   | `/api/screenshot`    | Store a captured screenshot                     |
| GET    | `/api/screenshots`   | List recent screenshots (`page`, `limit`)       |
| GET    | `/api/stats`         | Aggregated dashboard statistics                 |
| GET    | `/api/health`        | Health check                                    |

Example request:

```bash
curl -X POST http://localhost:5000/api/activity \
  -H "Content-Type: application/json" \
  -d '{"url":"https://github.com","title":"GitHub","eventType":"url_change"}'
```

---

## 🖼️ Screenshots

> Add screenshots of the popup and dashboard here once you've run the project locally, e.g.:
>
> `docs/popup-preview.png`
> `docs/dashboard-preview.png`

---

## 🔭 Future Improvements

- Replace the rule-based classifier with a real ML/NLP model (e.g. a small transformer or embeddings-based classifier)
- Add user authentication and multi-device sync
- Add weekly/monthly trend charts (Chart.js) to the dashboard
- Add browser notifications for productivity nudges
- Add a "focus mode" that blocks distracting categories
- Package and publish to the Chrome Web Store
- Add automated tests (Jest for backend, Playwright for extension E2E)

---

## 📄 License

MIT
