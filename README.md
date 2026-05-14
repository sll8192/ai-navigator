# AI Navigator

AI tool directory website, inspired by ai-bot.cn. Built with React + Vite (frontend) and Python (backend).

## Features

- **414+ AI tools** scraped from ai-bot.cn, organized into **17 categories**
- Frontend-backend separated architecture
- Real-time search across all tools
- Category-based browsing with filtering
- Dark mode support
- Responsive design (mobile, tablet, desktop)
- Smooth animations and interactions

## Quick Start

### Prerequisites

- Node.js 18+
- Python 3.8+

### Install & Run

```bash
# 1. Start the backend server
cd backend
python server.py
# Backend runs on http://localhost:3001

# 2. Start the frontend (in another terminal)
cd frontend
npm install
npm run dev
# Frontend runs on http://localhost:5173
```

Open http://localhost:5173 in your browser.

### API Endpoints

| Endpoint | Description |
|----------|-------------|
| `GET /api/categories` | All categories with tools |
| `GET /api/tools` | All tools (flat list) |
| `GET /api/categories/:id/tools` | Tools for a specific category |
| `GET /api/search?keyword=xxx` | Search tools by keyword |

## Project Structure

```
ai-navigator/
├── frontend/               # React + Vite + Tailwind CSS
│   ├── src/
│   │   ├── components/     # Reusable components
│   │   ├── pages/          # Page components
│   │   ├── hooks/          # Custom hooks
│   │   ├── services/       # API service layer
│   │   ├── types/          # TypeScript types
│   │   ├── App.tsx         # Root component with routing
│   │   ├── main.tsx        # Entry point
│   │   └── index.css       # Global styles
│   ├── public/             # Static assets
│   └── package.json
├── backend/                # Python HTTP server
│   ├── server.py           # API server
│   └── data.json           # Scraped AI tools data
└── README.md
```

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + TypeScript + Vite |
| Styling | Tailwind CSS + Custom CSS Variables |
| Routing | React Router v7 |
| Icons | Lucide React |
| Backend | Python (stdlib http.server) |
| Data | Scraped from ai-bot.cn |
