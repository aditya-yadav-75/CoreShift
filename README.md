# CoreShift — Migrating a 1.2 Million-Line COBOL Core Banking System

**Case Study No. 13** | Software Engineering & Project Management (B.Tech CSE, Semester III)

> **Educational Simulation Disclaimer:** CoreShift is an academic demonstration platform built for Case Study No. 13. All account identifiers, balances, product distributions, and transactions are **synthetic**. CoreShift does **not** connect to real COBOL banking infrastructure or process real financial transactions.

---

## Project Overview
A cooperative bank runs a 1989–2004 COBOL core banking system (**1,200 KLOC**) servicing **900,000 accounts** across **14 product types**. Only **4 subject-matter experts (SMEs)** understand the system, **2 of whom retire next year**, and the legacy core cannot handle regulator-mandated **instant-payment volumes**.

CoreShift demonstrates:
- **Strangler-Fig incremental migration** (avoiding single big-bang cutover).
- **Independent Legacy COBOL vs. Modern CoreShift calculation engines** using **exact integer-paisa (`BigInt`) arithmetic** (zero floating-point drift).
- **Parallel-run regression & reconciliation** enforcing **0 paise unexplained variance** (flagging any 1-paisa discrepancy unless explained by an explicitly authorized rounding rule `RBI-RND-01`).
- **Stratified sampling** across Products 01–13 (`899,970` accounts) plus **100% census testing** of all **30 accounts** in Product 14.
- **Software Quality Assurance** (`310` pre-release & `48` post-release defects in `220 KLOC` → `1.409` & `0.218` defects/KLOC, `86.59%` DRE).
- **Basic COCOMO (Semi-Detached)** effort/duration/staffing estimation (`1,200` vs `220 KLOC`, `81.67%` LOC reduction, LOC-ratio fallacy explanation).
- **RMMM Risk Management** (prioritizing the 2 retiring legacy experts) and **7 UML/Architecture Mermaid diagrams**.
- **Enterprise Settings & Theme System** (Light, Dark, and System themes, profile avatar upload, active session tracking & password rotation invalidation, DB-backed notification preferences, and locale-aware `en-IN`/`en-US` formatting).

---

## Tech Stack
- **Frontend:** React 19 + TypeScript + Vite + Tailwind CSS v4 + Lucide React + Recharts + Mermaid
- **Backend:** Node.js + Express + TypeScript + Zod
- **Database:** SQLite + Prisma ORM (`database/schema.prisma`)
- **Authentication & Sessions:** `bcrypt` password hashing + HMAC-SHA256 HTTP-only cookies + DB session revocation + CSRF double-submit protection
- **Testing:** Vitest + Supertest (`tests/`)
- **Academic Deliverables:** Editable `.docx`, `.pdf`, and 6-slide `.pptx` (`deliverables/`)

---

## Folder Structure
```text
CORESHIFT/
├── apps/
│   ├── backend/          # Express API, Auth/CSRF middleware, Legacy & Modern engines
│   └── frontend/         # React + Vite UI with Light/Dark/System themes & 9 views
├── database/             # Prisma SQLite schema, migrations, and reproducible seed.ts
├── docs/                 # 8 academic/technical Markdown docs + 7 Mermaid .mmd diagrams
├── deliverables/         # Final DOCX report, PDF report, 6-slide PPTX, screenshots
├── tests/                # Vitest unit, financial precision, auth, & API integration tests
├── .env.example          # Environment template (placeholders only)
└── package.json          # Workspace scripts
```

---

## Setup & Startup Instructions

### Prerequisites
- Node.js `>= 20` and npm `>= 10`

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
Copy `.env.example` to `.env` and fill in your local development values (never commit `.env`):
```bash
cp .env.example .env
```
Required variables in `.env`:
- `PORT=4000`
- `NODE_ENV=development`
- `FRONTEND_ORIGIN=http://localhost:5173`
- `DATABASE_URL="file:./coreshift.db"`
- `SESSION_SECRET` — generate a strong random string (e.g., `openssl rand -hex 32`)
- `DEMO_ADMIN_EMAIL` — email for your seeded local demo user
- `DEMO_ADMIN_PASSWORD` — password for your seeded local demo user (min 8 characters)
- `DEMO_ADMIN_NAME` — display name for your seeded local demo user

### 3. Setup & Seed Database
```bash
npm run db:generate
npm run db:migrate
npm run db:seed
```
Use the `DEMO_ADMIN_EMAIL` and `DEMO_ADMIN_PASSWORD` values you configured in `.env` to sign in on `/login`.

### 4. Run Backend & Frontend
Start both concurrently:
```bash
npm run dev
```
Or individually:
```bash
npm run dev:backend   # http://localhost:4000
npm run dev:frontend  # http://localhost:5173
```

### 5. Run Tests & Production Build
```bash
npm test      # Vitest unit + financial precision + auth/settings integration tests
npm run build # TypeScript + Vite production build
```

---

## Known Limitations
- Simulated COBOL behaviour models representative 1989–2004 fixed-point truncation, 360-day heritage divisors, and penalty boundary bugs for academic demonstration rather than parsing live mainframe JCL/COBOL binaries.
- The 900,000-account cooperative bank universe is represented by exact product-level aggregates (`900,000` total, `30` in Product 14) paired with ~96 representative synthetic account fixtures (including all 30 Product 14 accounts).
