# StudyRhythm — Smart Academic Analytics Platform

[![React 19](https://img.shields.io/badge/React-19.0.0-61DAFB?logo=react&logoColor=white&style=flat-square)](https://react.dev/)
[![TypeScript 5](https://img.shields.io/badge/TypeScript-5.4.5-3178C6?logo=typescript&logoColor=white&style=flat-square)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-5.2.11-646CFF?logo=vite&logoColor=white&style=flat-square)](https://vitejs.dev/)
[![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-3.4.3-38B2AC?logo=tailwindcss&logoColor=white&style=flat-square)](https://tailwindcss.com/)
[![Express](https://img.shields.io/badge/Express-4.19.2-000000?logo=express&logoColor=white&style=flat-square)](https://expressjs.com/)
[![Prisma ORM](https://img.shields.io/badge/Prisma_ORM-5.14.0-2D3748?logo=prisma&logoColor=white&style=flat-square)](https://www.prisma.io/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.100+-009688?logo=fastapi&logoColor=white&style=flat-square)](https://fastapi.tiangolo.com/)
[![Gemini AI](https://img.shields.io/badge/Gemini_AI-Flash_1.5-blue?logo=google&logoColor=white&style=flat-square)](https://ai.google.dev/)

> **Turn study habits into measurable academic improvement.**
>
> StudyRhythm is a containerized, full-stack academic analytics planner. It combines structured Pomodoro work blocks, color-coded subject configurations, and exam timelines with a machine learning engine and Gemini AI. This stack tracks rolling workloads, isolates distraction thresholds, graphs grade trends, and generates weekly study guides.

---

## 🌟 Key Features

*   **Glassmorphic Light Theme UI**: A high-fidelity user interface built with translucent panels, ambient background mesh gradients, and responsive layouts.
*   **Smart Pomodoro Timer**: Starts at a 3-hour focus session by default. Features a circular SVG progress track, live distraction flag counter, dynamically scaling break intervals (up to 30 mins), and localized Audio Web API beep chime notifications.
*   **Subject & Assessment Trackers**: Credit weights, professor information, priority ranks (EASY/MEDIUM/HARD), color tagging, and exam confidence indexes.
*   **ML Grade Forecasting**: Scikit-Learn Least-Squares Linear Regression model mapping study hours to exam grades.
*   **Habit Discovery Engine**: Computes rolling Pearson Correlation coefficients between prep hours and academic results. Maps productivity vs. distraction across study environments (Home, Cafe, Library, etc.).
*   **Burnout Risk Dial**: Real-time alerts flagging late-night study cycles (sessions past 10 PM) and rolling workload pressures.
*   **Gemini AI Coach**: Translates academic logs into summaries, target actionables, and weekly revision timetables.

---

## 🏗️ Architecture & Stack

```mermaid
graph TD
    Client[React 19 Frontend - Port 3000] -->|HTTP / REST API| Gateway[Express Gatekeeper - Port 5000]
    Gateway -->|Local ORM Client| DB[(PostgreSQL / SQLite)]
    Gateway -->|Redis Client| Cache[(Redis Cache)]
    Gateway -->|REST / JSON| Python[FastAPI ML Service - Port 8000]
    Gateway -->|HTTP API SDK| Gemini[Google Gemini AI Coach]
    Python -->|Data Reads| DB
```

*   **Frontend**: React 19, TypeScript, Vite, Tailwind CSS, Recharts, Zustand (persistent timer states), Axios, React Query.
*   **Backend**: Node.js, Express, TypeScript, Prisma ORM, JWT Auth (Access & Refresh tokens).
*   **Analytics Microservice**: Python, FastAPI, Pandas, NumPy, Scikit-Learn.
*   **AI Engine**: Gemini 1.5 Flash SDK.
*   **Database**: SQLite (`dev.db` for local testing) and PostgreSQL (for production).
*   **Cache**: Redis (for dashboard analytics and leaderboards).

---

## 📂 Project Structure

```text
studyrhythm/
├── client/                 # React frontend client (Vite)
│   ├── src/
│   │   ├── pages/          # Dashboard, Login, Pomodoro, Subjects, Exams, Calendar, Analytics
│   │   ├── store/          # Zustand global store (persistent timer tracking)
│   │   └── App.tsx         # Layout wrapper and routing configs
│   └── package.json
├── server/                 # Express backend server
│   ├── prisma/
│   │   ├── schema.prisma   # Relational DB models schema
│   │   └── seed.ts         # Seeding script (30 days of dummy history)
│   ├── src/
│   │   ├── controllers/    # API controllers (Auth, Sessions, Exams, Goals)
│   │   ├── middleware/     # JWT Auth check
│   │   └── index.ts        # Server entrypoint
│   └── package.json
├── analytics-service/      # Python FastAPI service
│   ├── app/
│   │   ├── stats.py        # Pearson correlation and burnout risk formulas
│   │   ├── prediction.py   # Scikit-learn regression models
│   │   └── main.py         # API endpoints
│   └── requirements.txt
├── docker-compose.yml      # Container orchestra config
└── package.json            # Workspace scripts runner
```

---

## 🚀 Setup & Installation

### 1. Prerequisites
Ensure you have the following installed:
*   [Node.js](https://nodejs.org/) (v18+)
*   [Python](https://www.python.org/) (v3.10+)
*   [SQLite](https://www.sqlite.org/) or [PostgreSQL](https://www.postgresql.org/)

### 2. Clone the Repository
```bash
git clone https://github.com/mansisanodia/studyrhythm.git
cd studyrhythm
```

### 3. Install Dependencies
Install dependencies for root, client, server, and python packages:
```bash
npm run install:all
```

### 4. Environment Variables Setup
Create a `.env` configuration file inside the `server/` directory:
```bash
# server/.env
PORT=5000
DATABASE_URL="file:./dev.db" # Default SQLite DB path
JWT_SECRET="studyrhythm_super_secret_fallback_key"
REFRESH_SECRET="studyrhythm_refresh_secret_fallback_key"
PYTHON_SERVICE_URL="http://localhost:8000"
GEMINI_API_KEY="YOUR_GOOGLE_GEMINI_API_KEY_HERE"
```

If you plan to run the Python service standalone, set up its environment:
```bash
# analytics-service/.env
DATABASE_URL="file:../server/prisma/dev.db"
```

### 5. Database Migration & Seeding
Initialize the SQLite database schema and populate it with 30 days of correlated study logs:
```bash
# Generate Prisma Client
npm run prisma:generate --prefix server

# Deploy migration schema
npx prisma migrate dev --name init --schema=server/prisma/schema.prisma

# Seed academic history
npm run prisma:seed --prefix server
```

---

## 💻 Running Locally

### Start Stack Concurrently
You can launch both the React Client and the Express Server concurrently with:
```bash
npm run dev:local
```
*   **React App**: [http://localhost:3000](http://localhost:3000)
*   **Express API**: [http://localhost:5000](http://localhost:5000)

*(The Express backend includes native TypeScript math fallbacks for correlation and linear forecasting, so the application is fully functional even if the Python service is stopped.)*

### Start Python ML Microservice (Optional)
To launch the Scikit-learn FastAPI service alongside:
```bash
# Start FastAPI
npm run dev:analytics
```
*   **FastAPI endpoints**: [http://localhost:8000](http://localhost:8000)

---

## 🐳 Docker Deployment

To launch the full production environment (Client, API Server, Python Service, PostgreSQL Database, and Redis cache):
```bash
# Boot containers
docker-compose up --build
```
The client page will bind to [http://localhost:3000](http://localhost:3000).

---

## 🧪 Verification Walkthrough

1.  **Demo Account Login**: Click the **"One-Click Demo Account Login"** button on the sign-in screen to authenticate instantly as `test@studyrhythm.com`.
2.  **Dashboard Heatmap**: Inspect 30 days of calendar heatmaps, subject focus percentages, and productivity ratings.
3.  **Pomodoro Session**: Start a 3-hour timer. Click **"Flag Interruption"** to log distraction markers. At completion, the app chimes and records the session automatically.
4.  **Advanced Analytics**: Open the Analytics tab to view linear regression GPA forecasts and study hour recommendations generated by Gemini AI.

---

## 📄 License
Distributed under the MIT License. See `LICENSE` for more details.

## 🤝 Contact
GitHub: [@mansisanodia](https://github.com/mansisanodia)
