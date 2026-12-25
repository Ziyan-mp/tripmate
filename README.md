# TripMate – Complete College IV Trip Companion (PWA)

TripMate is a modern, mobile-first, installable **Progressive Web Application (PWA)** built for college **Industrial Visit (IV)** trips. Students can view day-wise itineraries, mark **bulk attendance for themselves and friends** at every destination, explore verified destination history/attractions/food spots, view routes on an interactive Leaflet map, upload trip memories, and access emergency contacts offline. Coordinators get a complete dashboard to manage trips, students (including CSV import), schedules, destinations, attendance reports (CSV/Excel export), and announcements.

---

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS, React Router v6, Lucide React, Leaflet (OpenStreetMap), PWA (Manifest + Service Worker)
- **Backend:** Python FastAPI, SQLAlchemy ORM, Pydantic v2, OpenPyXL (Excel export)
- **Database:** MySQL 8.0 (`tripmate_database`) — with optional local SQLite fallback for quick demos (`USE_SQLITE_FALLBACK=true`)

---

## Project Structure

```text
tripmate/
├── database_schema.sql      # Complete MySQL 8.0 schema (16 normalized tables)
├── README.md
├── .gitignore
├── backend/
│   ├── requirements.txt
│   ├── .env.example
│   ├── .env                 # Local config (gitignored)
│   ├── uploads/             # Uploaded trip photos
│   └── app/
│       ├── main.py          # FastAPI entry point & startup seeding
│       ├── config.py        # Environment settings
│       ├── database.py      # SQLAlchemy engine (MySQL + optional SQLite fallback)
│       ├── models/          # 16 ORM models
│       ├── schemas/         # Pydantic validation schemas
│       ├── routers/         # auth, trips, itinerary, destinations, attendance, community
│       ├── services/seed.py # Clearly labeled sample demonstration data
│       └── utils/auth.py    # Signed session tokens & password hashing
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js
    ├── tailwind.config.js
    ├── public/
    │   ├── manifest.json    # PWA manifest
    │   ├── sw.js            # Offline caching service worker
    │   └── icons/           # 192x192 & 512x512 app icons
    └── src/
        ├── App.jsx
        ├── main.jsx
        ├── index.css
        ├── context/         # AuthContext, ToastContext
        ├── services/api.js  # REST client + offline cache helper
        ├── layouts/         # Responsive desktop sidebar + 5-tab mobile bottom nav
        ├── components/      # LoadingSpinner, EmptyState, InstallPrompt
        └── pages/           # All student & coordinator pages
```

---

## Demo Credentials (Sample Data)

A sample demonstration trip (**Bengaluru – Mysuru Tech & Heritage IV**, *Greenfield College of Engineering (Sample Data)*) is automatically seeded on first boot with verified historical information, 10 sample students, 2 buses, 3-day itinerary, announcements, and emergency contacts. All sample records can be edited or deleted from the Coordinator Panel.

| Role | Register Number / ID | Trip Joining Code | Password |
| :--- | :--- | :--- | :--- |
| **Student Demo** | `CS23002` (Ziyan MP) | `IV2026CS` | *(optional / leave blank)* |
| **Coordinator** | `COORD01` (Prof. Rajesh Nair) | *(not required)* | `admin123` |

---

## Setup & Running Locally

### 1. MySQL Database Setup

1. Make sure MySQL Server 8.0 is running.
2. Import the schema into MySQL (Workbench or CLI):
   ```powershell
   mysql -u root -p < d:\tripmate\database_schema.sql
   ```
3. Update `d:\tripmate\backend\.env` with your MySQL credentials:
   ```env
   DATABASE_URL=mysql+pymysql://root:YOUR_MYSQL_PASSWORD@localhost:3306/tripmate_database
   USE_SQLITE_FALLBACK=false
   ```
   *(For instant local preview before setting your MySQL password, `USE_SQLITE_FALLBACK=true` uses a local SQLite database file `backend/tripmate_local.db`.)*

### 2. Backend (FastAPI)

```powershell
cd d:\tripmate\backend
python -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

API docs available at: `http://127.0.0.1:8000/docs`

### 3. Frontend (React + Vite)

```powershell
cd d:\tripmate\frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser (or open on your phone on the same Wi-Fi using `--host` to test installing as a PWA!).

---

## Key Features Implemented

- **Simple Student & Coordinator Auth** — Register number + Trip joining code (duplicate registration prevented per trip).
- **Home Dashboard** — Hero cover, countdown (upcoming) / progress bar (ongoing) / completed summary, next destination & activity, latest announcement, quick actions.
- **Day-wise Itinerary** — Vertical timeline, activity types, completed/current/upcoming states, offline cached copy, coordinator add/edit/toggle/delete.
- **Bulk Attendance for Self & Friends** — Destination-specific checklist, search, Select All/Clear, live counts & percentage, duplicate attendance prevented by unique DB constraint, `marked_by` & timestamp tracking, coordinator flip correction, full **Attendance Matrix** with **CSV & Excel (`.xlsx`) export**.
- **Destination Exploration** — Search, category filters, detail page with **History**, **Attractions**, **Food & Cafés**, **Visitor Info**, Google Maps navigation, favourites & personal notes.
- **Interactive Map** — Leaflet + OpenStreetMap with numbered destination pins, connecting route polyline, map/list view toggle, and optional browser Geolocation.
- **Participants Directory** — Search, bus allocation filters, one-tap call, coordinator CSV import.
- **Announcements & Memories** — Priority badges, unread markers, multipart photo upload to `/uploads`, destination filter, moderation.
- **Emergency Info & Expenses/Packing** — Offline-ready contacts, hotel info, one-tap `tel:` call links, personal expense tracker, and packing checklist.
- **Coordinator Dashboard** — Full CRUD across trips, students, CSV import, itinerary days/activities, destinations, attractions, food spots, and emergency contacts.
- **Installable PWA** — Web App Manifest, custom icons, service worker caching for itinerary, destinations, dashboard, and emergency contacts, and in-app install prompt banner.

---

## Deployment Notes

- **Frontend (Vercel):** Set root directory to `frontend`, build command `npm run build`, output `dist`, and environment variable `VITE_API_URL=https://your-backend.onrender.com`.
- **Backend (Render):** Root directory `backend`, build `pip install -r requirements.txt`, start `uvicorn app.main:app --host 0.0.0.0 --port $PORT`. Set `DATABASE_URL`, `SECRET_KEY`, `CORS_ORIGINS`, and `USE_SQLITE_FALLBACK=false`.
- **Database:** Any MySQL 8.0-compatible host (Railway, PlanetScale/TiDB, Aiven MySQL, AWS RDS, etc.).
