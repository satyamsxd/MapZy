<p align="center">
  <img src="https://img.shields.io/badge/MapZy-AI%20Powered%20Civic%20Platform-7c3aed?style=for-the-badge&logo=openstreetmap&logoColor=white" alt="MapZy" />
</p>

<h1 align="center">🗺️ MapZy</h1>

<p align="center">
  <strong>AI-Powered Civic Complaint Management & Urban Intelligence Platform</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19.2-61DAFB?style=flat-square&logo=react&logoColor=white" alt="React" />
  <img src="https://img.shields.io/badge/Node.js-Express%205-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/Python-FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white" alt="FastAPI" />
  <img src="https://img.shields.io/badge/PostgreSQL-PostGIS-4169E1?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/Firebase-Auth-FFCA28?style=flat-square&logo=firebase&logoColor=black" alt="Firebase" />
  <img src="https://img.shields.io/badge/AI-Multi%20Provider-FF6F00?style=flat-square&logo=google-gemini&logoColor=white" alt="AI" />
  <img src="https://img.shields.io/badge/Leaflet-Maps-199900?style=flat-square&logo=leaflet&logoColor=white" alt="Leaflet" />
  <img src="https://img.shields.io/badge/Socket.IO-Realtime-010101?style=flat-square&logo=socket.io&logoColor=white" alt="Socket.IO" />
</p>

<p align="center">
  MapZy is a full-stack, AI-integrated civic complaint management platform that empowers citizens to report urban infrastructure issues (potholes, garbage, water logging, street lights) and enables municipal administrators to manage, analyze, and resolve them efficiently using machine learning-powered hotspot detection, safe route planning, and real-time geospatial visualization.
</p>

---

## 📑 Table of Contents

- [Features](#-features)
- [Architecture](#-architecture)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Getting Started](#-getting-started)
- [Environment Variables](#-environment-variables)
- [Database Setup](#-database-setup)
- [API Reference](#-api-reference)
- [AI & ML Pipeline](#-ai--ml-pipeline)
- [Security](#-security)
- [Deployment](#-deployment)
- [Scripts & Utilities](#-scripts--utilities)
- [Contributing](#-contributing)
- [License](#-license)

---

## ✨ Features

### 🏠 Citizen Portal
- **Interactive Map Reporting** — Click anywhere on a Leaflet map to pin a complaint location with description, severity (1–5), and optional photo upload.
- **AI Safe Route Planner** — Get AI-generated safe vs. fast route comparisons that avoid high-risk complaint areas using OSRM integration and real-time complaint data.
- **Complaint History** — View, track, and filter your submitted complaints with real-time status updates (Pending → In Progress → Resolved).
- **Live Statistics** — See your personal complaint stats with resolution rate progress bars.
- **AI Chatbot** — Context-aware chatbot powered by a multi-provider AI system (Gemini, Groq, Grok, OpenAI) with automatic failover and live database context injection.

### 🛡️ Admin Dashboard
- **Overview Dashboard** — At-a-glance stats: total complaints, high-priority count, SLA breaches, and average resolution time.
- **Live Heatmap** — Real-time severity-weighted heatmap visualization with multi-level aggregation (grid, cluster, point) that adapts to zoom level.
- **AI Cluster Analysis** — DBSCAN-powered geospatial clustering that automatically identifies complaint hotspots with priority scoring (0–100).
- **Hotspot Detection Panel** — Detailed hotspot cards showing cluster center, radius, complaint count, average severity, and priority level.
- **Complaint Management** — Full CRUD with status workflow, bulk status updates (e.g., move all Pending → In Progress), resolution notes, and individual status toggling.
- **Area Leaderboard** — Performance rankings for administrative areas (city/ward level) with weighted scoring: Resolution Rate (40%), Avg Resolution Time (30%), SLA Adherence (20%), High Priority Handling (10%).
- **CSV Export** — One-click export of all complaint data with reporter details, coordinates, timestamps, and status.
- **Severity & Status Filters** — Global filters that cascade across all dashboard views.

### 🤖 AI & Intelligence
- **Multi-Provider AI Rotation** — Automatic failover across Gemini 2.0 Flash → Groq (Llama 3.3 70B) → xAI Grok 3 Mini → OpenAI GPT-3.5, with per-provider cooldown management for rate limits.
- **DBSCAN Geospatial Clustering** — Machine learning-based density clustering using scikit-learn's DBSCAN algorithm with Haversine distance calculation for accurate geographic grouping.
- **Risk-Aware Route Planning** — Grid-based risk scoring system that evaluates complaint density and severity along potential routes, providing safe route alternatives with risk statistics.
- **Smart Fallback System** — When all AI providers are unavailable, the chatbot uses keyword-matching heuristics combined with live database statistics to provide meaningful responses.
- **Live Context Injection** — The chatbot system prompt is dynamically built with real-time data from PostgreSQL (complaint counts, severity distribution, recent complaints).

### 🔄 Real-Time Features
- **Socket.IO Integration** — Instant push notifications to admin dashboards when new complaints are submitted or statuses change.
- **Server-Sent Events (SSE)** — Streaming heatmap updates for live visualization without page refresh.
- **Optimistic UI Updates** — Frontend immediately reflects changes while syncing with the backend.

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     FRONTEND (React 19)                     │
│  Vite + TailwindCSS + Leaflet + React Router + Socket.IO    │
│                                                             │
│  ┌──────────┐  ┌──────────────┐  ┌────────────────────────┐ │
│  │ AuthPage │  │CitizenDash   │  │ AdminDashboard         │ │
│  │ (Login/  │  │• Map Report  │  │• Overview + Stats      │ │
│  │  Signup) │  │• Route Plan  │  │• Heatmap (Live)        │ │
│  │          │  │• History     │  │• AI Cluster Analysis   │ │
│  │          │  │• AI Chatbot  │  │• Leaderboard           │ │
│  └──────────┘  └──────────────┘  │• Complaint Management  │ │
│                                  │• CSV Export             │ │
│                                  │• AI Chatbot             │ │
│                                  └────────────────────────┘ │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTPS / WebSocket
┌────────────────────────▼────────────────────────────────────┐
│              NODE.JS BACKEND (Express 5)                    │
│  Port 5001 │ JWT Auth │ Helmet │ Rate Limiting │ HPP       │
│                                                             │
│  Routes: /api/auth, /api/complaints, /api/ai,               │
│          /api/heatmap, /api/leaderboard, /api/chatbot       │
│                                                             │
│  ┌─────────────┐  ┌──────────────┐  ┌───────────────────┐  │
│  │ Firebase    │  │ Socket.IO    │  │ Multi-Provider AI │  │
│  │ Admin SDK   │  │ (Real-time)  │  │ (Gemini/Groq/     │  │
│  │ (ID Token   │  │              │  │  Grok/OpenAI)     │  │
│  │  Verify)    │  │              │  │                   │  │
│  └─────────────┘  └──────────────┘  └───────────────────┘  │
└────────────────────────┬────────────────────────────────────┘
                         │
        ┌────────────────┼────────────────┐
        ▼                ▼                ▼
┌──────────────┐ ┌──────────────┐ ┌──────────────┐
│ PostgreSQL   │ │ Python AI    │ │   OSRM       │
│ + PostGIS    │ │ (FastAPI)    │ │  (Routing)   │
│              │ │ Port 8000    │ │  Port 5002   │
│ • users      │ │              │ │              │
│ • complaints │ │ • DBSCAN     │ │ • Safe Route │
│ • admin_areas│ │ • Clustering │ │ • Fast Route │
│ • metrics    │ │ • Route Plan │ │              │
│ • snapshots  │ │ • Heatmap    │ │              │
└──────────────┘ └──────────────┘ └──────────────┘
```

---

## 🛠️ Tech Stack

### Frontend
| Technology | Version | Purpose |
|---|---|---|
| React | 19.2 | UI framework with hooks & functional components |
| Vite | 7.2 | Build tool & dev server with HMR |
| TailwindCSS | 3.4 | Utility-first CSS framework |
| Leaflet | 1.9 | Interactive map rendering |
| react-leaflet | 5.0 | React bindings for Leaflet |
| leaflet.heat | 0.2 | Heatmap layer plugin |
| leaflet-routing-machine | 3.2 | Route display on maps |
| React Router | 7.12 | Client-side routing with protected routes |
| Axios | 1.13 | HTTP client for API calls |
| Socket.IO Client | 4.8 | Real-time WebSocket communication |
| Firebase | 12.8 | Google OAuth & email/password auth |

### Backend (Node.js)
| Technology | Version | Purpose |
|---|---|---|
| Express | 5.2 | Web framework for REST API |
| Firebase Admin | 13.6 | Server-side ID token verification |
| PostgreSQL (pg) | 8.17 | Database driver |
| Socket.IO | 4.8 | Real-time bidirectional events |
| JSON Web Token | 9.0 | Session management (7-day expiry) |
| Helmet | 8.1 | HTTP security headers |
| express-rate-limit | 8.3 | API rate limiting (300 req/15 min) |
| hpp | 0.2 | HTTP parameter pollution protection |
| Multer | 2.0 | Multipart file upload handling |
| @google/generative-ai | 0.24 | Gemini AI SDK |
| Axios | 1.13 | Calls to Groq/OpenAI/xAI APIs |

### Backend (Python AI Microservice)
| Technology | Version | Purpose |
|---|---|---|
| FastAPI | ≥0.110 | High-performance async API framework |
| Uvicorn | ≥0.28 | ASGI server |
| scikit-learn | ≥1.4 | DBSCAN clustering algorithm |
| NumPy | ≥1.26 | Numerical computations |
| SQLAlchemy | ≥2.0 | ORM for database access |
| psycopg2 | ≥2.9 | PostgreSQL adapter |
| GeoAlchemy2 | ≥0.14 | Geospatial extensions for SQLAlchemy |
| Shapely | ≥2.0 | Geometric operations |
| Pydantic | ≥2.0 | Data validation & serialization |

### Database
| Technology | Purpose |
|---|---|
| PostgreSQL | Primary relational database |
| PostGIS | Spatial extension for geographic queries (POINT, GIST indexes) |
| Supabase (optional) | Managed PostgreSQL hosting |

---

## 📁 Project Structure

```
MapZy/
├── README.md
├── .gitignore
│
├── frontend/                          # React SPA (Vite)
│   ├── index.html                     # Entry HTML
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── vercel.json                    # Vercel SPA rewrites
│   ├── .env.example
│   └── src/
│       ├── main.jsx                   # App entry point
│       ├── App.jsx                    # Router setup
│       ├── App.css                    # Global styles
│       ├── index.css                  # TailwindCSS + custom design system
│       ├── firebase.js                # Firebase client config
│       ├── pages/
│       │   ├── AuthPage.jsx           # Login / Signup (Email + Google OAuth)
│       │   ├── CitizenDashboard.jsx   # Citizen portal with map & route planner
│       │   ├── AdminDashboard.jsx     # Admin portal with analytics
│       │   └── LoginPage.jsx          # Legacy login page
│       ├── components/
│       │   ├── ProtectedRoute.jsx     # Role-based route guard
│       │   ├── RoleToggle.jsx         # Citizen/Admin role selector
│       │   ├── Input.jsx              # Styled form input
│       │   ├── GoogleButton.jsx       # Google OAuth button
│       │   ├── OtpModal.jsx           # OTP verification modal
│       │   ├── ComplaintModal.jsx      # Complaint submission form
│       │   ├── ComplaintList.jsx       # Paginated complaint table
│       │   ├── AdminHeatmap.jsx        # Leaflet heatmap for admin
│       │   ├── OptimizedHeatmap.jsx    # Performance-optimized heatmap
│       │   ├── Leaderboard.jsx         # Area performance rankings
│       │   ├── AiChatbot.jsx           # Floating AI chatbot widget
│       │   ├── StatCard.jsx            # Dashboard stat card
│       │   └── StatusBadge.jsx         # Complaint status badge
│       ├── ai_components/
│       │   ├── AiHotspots.jsx          # AI hotspot visualization
│       │   ├── ClusterHeatmap.jsx      # DBSCAN cluster heatmap
│       │   ├── HotspotPanel.jsx        # Hotspot details panel
│       │   ├── RoutePlanner.jsx        # Mapbox route planner
│       │   └── OsrmRoutePlanner.jsx    # OSRM-based route planner
│       └── utils/
│           └── logout.js              # Logout utility
│
├── backend/                           # Node.js + Python services
│   ├── server.js                      # Express entry point (port 5001)
│   ├── socket.js                      # Socket.IO initialization
│   ├── package.json
│   ├── .env.example
│   ├── main.py                        # FastAPI main app (port 8000)
│   ├── ai_service.py                  # Standalone AI microservice
│   ├── requirements.txt               # Python dependencies
│   ├── start-python-ai.bat            # Windows startup script
│   ├── start-python-ai.sh             # Unix startup script
│   ├── src/
│   │   ├── db.js                      # PostgreSQL connection pool
│   │   ├── firebaseAdmin.js           # Firebase Admin SDK init
│   │   ├── routes/
│   │   │   ├── auth.routes.js         # POST /api/auth/firebase
│   │   │   ├── complaint.routes.js    # CRUD /api/complaints
│   │   │   ├── ai.routes.js           # AI analysis endpoints
│   │   │   ├── heatmap.routes.js      # Heatmap data endpoints
│   │   │   ├── leaderboard.routes.js  # Performance rankings
│   │   │   └── chatbot.routes.js      # AI chatbot endpoints
│   │   ├── controllers/
│   │   │   ├── auth.controller.js     # Firebase token verify + JWT issue
│   │   │   ├── complaint.controller.js# Create, update, list, export, bulk
│   │   │   ├── ai.controller.js       # AI clustering proxy
│   │   │   ├── heatmap.controller.js  # Grid/point/cluster heatmap + SSE
│   │   │   ├── leaderboard.controller.js    # Performance scoring
│   │   │   ├── leaderboard.simple.controller.js  # Simplified leaderboard
│   │   │   └── chatbot.controller.js  # Multi-provider AI chat
│   │   └── middleware/
│   │       ├── auth.middleware.js      # JWT verification middleware
│   │       └── upload.middleware.js    # Multer file upload config
│   ├── ai/
│   │   ├── __init__.py
│   │   ├── clustering.py              # GeospatialClusterer (DBSCAN)
│   │   └── models.py                  # Pydantic request models
│   ├── database/
│   │   ├── init_schema.sql            # Core tables (users, complaints, admin_areas)
│   │   ├── leaderboard.sql            # Leaderboard tables, functions, triggers
│   │   └── leaderboard_simple.sql     # Simplified leaderboard schema
│   ├── scripts/
│   │   ├── diagnose-db.js             # Database diagnostic tool
│   │   ├── optimize-database.js       # DB optimization
│   │   ├── optimize-heatmap-database.js  # Heatmap-specific optimization
│   │   ├── simple-optimize.js         # Safe DB optimization
│   │   ├── quick-optimize.js          # Quick optimization pass
│   │   ├── refresh-heatmap.js         # Refresh heatmap cache
│   │   └── update-leaderboard.js      # Manual leaderboard update
│   └── uploads/                       # Uploaded complaint images
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** ≥ 18.x
- **Python** ≥ 3.10
- **PostgreSQL** ≥ 14 with **PostGIS** extension
- **Firebase Project** with Authentication enabled (Google + Email/Password)
- At least one AI API key (Gemini, Groq, OpenAI, or xAI)

### 1. Clone the Repository

```bash
git clone https://github.com/your-username/MapZy.git
cd MapZy
```

### 2. Backend Setup

```bash
cd backend

# Install Node.js dependencies
npm install

# Install Python dependencies
pip install -r requirements.txt

# Copy environment template and configure
cp .env.example .env
# Edit .env with your credentials (see Environment Variables section)
```

### 3. Database Setup

```bash
# Connect to PostgreSQL and create the database
psql -U postgres -c "CREATE DATABASE mapzy;"

# Enable PostGIS
psql -U postgres -d mapzy -c "CREATE EXTENSION IF NOT EXISTS postgis;"

# Run the schema initialization
psql -U postgres -d mapzy -f database/init_schema.sql

# Set up leaderboard tables (optional)
psql -U postgres -d mapzy -f database/leaderboard.sql
```

### 4. Frontend Setup

```bash
cd ../frontend

# Install dependencies
npm install

# Copy environment template and configure
cp .env.example .env
# Edit .env with your Firebase config
```

### 5. Start Development Servers

```bash
# Terminal 1 — Node.js Backend (port 5001)
cd backend
npm start

# Terminal 2 — Python AI Service (port 8000)
cd backend
python ai_service.py

# Terminal 3 — React Frontend (port 5173)
cd frontend
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## 🔐 Environment Variables

### Backend (`backend/.env`)

```env
# Server
PORT=5001

# Firebase (paste your service account JSON as a single-line string)
FIREBASE_SERVICE_ACCOUNT='{"type":"service_account","project_id":"...","private_key":"...",...}'

# PostgreSQL
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/mapzy
DB_USER=postgres
DB_PASSWORD=YOUR_PASSWORD
DB_HOST=localhost
DB_PORT=5432
DB_NAME=mapzy

# JWT Secret (generate a strong random string)
JWT_SECRET=your_jwt_secret_here

# External Services
OSRM_URL=http://127.0.0.1:5002
PYTHON_SERVICE_URL=http://localhost:8000

# AI Providers (at least one required)
GEMINI_API_KEY=your_gemini_key
GROQ_API_KEY=your_groq_key
XAI_API_KEY=your_xai_key
OPENAI_API_KEY=your_openai_key

# CORS
FRONTEND_URL=https://your-frontend.vercel.app
```

### Frontend (`frontend/.env`)

```env
VITE_API_URL=http://localhost:5001
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_APP_ID=your_firebase_app_id
```

---

## 🗄️ Database Setup

### Core Schema

The database uses PostgreSQL with PostGIS for spatial data. Three core tables:

| Table | Purpose |
|---|---|
| `users` | Citizen/Admin accounts linked to Firebase UIDs |
| `complaints` | Geo-located complaints with `geography(POINT, 4326)` column |
| `admin_areas` | Administrative jurisdictions (state → city → ward hierarchy) |

### Spatial Indexes

```sql
-- GIST index on complaint locations for fast heatmap queries
CREATE INDEX complaints_location_idx ON complaints USING GIST (location);
CREATE INDEX complaints_status_idx ON complaints(status);
CREATE INDEX complaints_severity_idx ON complaints(severity);
CREATE INDEX complaints_created_at_idx ON complaints(created_at);
```

### Leaderboard Schema

Additional tables for performance tracking:

| Table | Purpose |
|---|---|
| `performance_metrics` | Period-based scores per admin area |
| `daily_snapshots` | Real-time daily performance tracking |
| `leaderboard_history` | Historical rank changes |

Includes stored procedures (`calculate_performance_score`, `update_monthly_leaderboard`) and triggers that automatically update metrics when complaint statuses change.

---

## 📡 API Reference

### Authentication
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/firebase` | Verify Firebase ID token, upsert user, return JWT |

### Complaints
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/complaints` | List complaints (filtered by role, status, severity) |
| `POST` | `/api/complaints` | Create complaint with location, description, severity, image |
| `PATCH` | `/api/complaints/:id/status` | Update complaint status |
| `PATCH` | `/api/complaints/bulk-update` | Bulk status transition |
| `POST` | `/api/complaints/:id/notes` | Add resolution notes |
| `GET` | `/api/complaints/export/csv` | Export all complaints as CSV |

### AI & Analysis
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/ai/cluster` | Run DBSCAN clustering on complaints |
| `POST` | `/api/ai/route` | Get safe vs. fast route comparison |
| `GET` | `/api/ai/hotspots` | Get detected hotspots |

### Heatmap
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/heatmap` | Adaptive heatmap data (grid/cluster/point by zoom) |
| `GET` | `/api/heatmap/stats` | Aggregate heatmap statistics |
| `GET` | `/api/heatmap/updates` | SSE stream for live updates |

### Leaderboard
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/leaderboard` | Area performance rankings (daily/weekly/monthly/yearly) |
| `GET` | `/api/leaderboard/my-area` | Admin's own area performance |
| `POST` | `/api/leaderboard/update` | Manually refresh leaderboard |

### Chatbot
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/chatbot/chat` | Send message, get AI response with context |
| `GET` | `/api/chatbot/suggestions` | Get dynamic conversation starters |

### Python AI Service (Port 8000)
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Service health check |
| `POST` | `/api/ai/cluster` | DBSCAN clustering endpoint |
| `POST` | `/api/ai/route` | Safe route planning with risk scoring |
| `GET` | `/docs` | Auto-generated FastAPI Swagger docs |

---

## 🧠 AI & ML Pipeline

### 1. DBSCAN Geospatial Clustering

The `GeospatialClusterer` class uses scikit-learn's DBSCAN algorithm for density-based spatial clustering:

- **Input**: Complaint coordinates (lat/lng) + severity scores
- **Parameters**: `eps_km` (max neighbor distance, default 0.5 km), `min_samples` (minimum cluster size, default 3)
- **Coordinate Conversion**: `eps_km / 111.0` converts kilometers to approximate degrees
- **Output**: Clusters with center coordinates, radius, complaint count, average severity, and priority score

**Hotspot Classification Logic:**
```
is_hotspot = (complaint_count >= 5) OR (complaint_count >= 3 AND avg_severity >= 4)
priority_score = min(count × 10 + avg_severity × 10, 100)
```

### 2. Risk-Aware Route Planning

The `RoutePlanner` class creates a grid-based risk map:

1. Divides the map into ~1.1 km grid cells
2. Calculates risk score per cell based on complaint count and severity
3. Generates safe route (30% lower risk, 10% longer) and fast route
4. Returns risk comparison and recommendation

### 3. Multi-Provider AI Chatbot

The chatbot uses a provider rotation system with automatic failover:

```
Gemini 2.0 Flash → Groq (Llama 3.3 70B) → xAI Grok 3 Mini → OpenAI GPT-3.5
```

- **Rate Limit Handling**: 2-minute cooldown on 429 errors, 10-minute on auth errors
- **Context Injection**: Live database stats (complaint counts, severity distribution, recent complaints) are injected into the system prompt
- **Smart Fallback**: When all providers fail, keyword-matching returns formatted responses using live DB data

---

## 🔒 Security

| Feature | Implementation |
|---|---|
| **Authentication** | Firebase Auth (Google OAuth + Email/Password) → Server-side ID token verification → Backend JWT (7-day expiry) |
| **Authorization** | Role-based access control (CITIZEN / ADMIN) with `ProtectedRoute` component and middleware |
| **HTTP Security** | Helmet.js for security headers |
| **Rate Limiting** | 300 requests per 15 minutes per IP on all `/api/` routes |
| **CORS** | Whitelist-based with support for Vercel and Render domains |
| **Parameter Pollution** | HPP middleware prevents HTTP parameter pollution |
| **Input Validation** | Request body size limited to 1 MB, message length capped at 1000 chars |
| **Admin Registration** | Protected by secret key (`MAPZY_ADMIN_2026`) |
| **Environment Secrets** | `.env` files excluded via `.gitignore`, Firebase private key newline fix for hosting platforms |

---

## 🚢 Deployment

### Frontend — Vercel

```bash
cd frontend
npm run build    # Generates dist/
# Deploy via Vercel CLI or GitHub integration
```

The `vercel.json` handles SPA routing:
```json
{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
```

### Backend — Render / Railway

1. Set all environment variables from `backend/.env.example`
2. **Build Command**: `npm install`
3. **Start Command**: `node server.js`
4. Ensure `trust proxy` is set (already configured: `app.set("trust proxy", 1)`)

### Python AI Service

```bash
# Start as a separate service
python ai_service.py
# Or use the provided scripts:
./start-python-ai.sh    # Unix
start-python-ai.bat     # Windows
```

### Database — Supabase

The schema is designed for Supabase compatibility. Run `database/init_schema.sql` in the Supabase SQL Editor.

---

## 📜 Scripts & Utilities

```bash
# Backend npm scripts
npm start                # Start Node.js server
npm run dev:heatmap      # Start with nodemon (auto-reload)
npm run start:ai         # Start Python AI service
npm run db:diagnose      # Diagnose database issues
npm run db:optimize      # Run database optimization
npm run db:optimize-safe # Safe optimization (no destructive ops)
npm run heatmap:refresh  # Refresh heatmap cache
npm run heatmap:stats    # Quick complaint statistics
npm run optimize:db-full # Full heatmap database optimization
```

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Commit changes: `git commit -m "feat: add your feature"`
4. Push to branch: `git push origin feature/your-feature`
5. Open a Pull Request

---

## 📄 License

This project is licensed under the ISC License.

---

<p align="center">
  Built with ❤️ using React, Node.js, Python, and AI
</p>