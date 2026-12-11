# CoreShift — Migrating a 1.2 Million-Line COBOL Core Banking System

**Case Study No. 13** | Software Engineering & Project Management (B.Tech CSE, Semester III)

> **Educational Simulation Disclaimer:** CoreShift is an academic demonstration platform built for Case Study No. 13. All account identifiers, balances, product distributions, and transactions are **synthetic**. CoreShift does **not** connect to real COBOL banking infrastructure or process real financial transactions.

---

## Project Overview
A cooperative bank runs a 1989–2004 COBOL core banking system (**1,200 KLOC**) servicing **900,000 aggregate accounts** across **14 product types**. Only **4 subject-matter experts (SMEs)** understand the system, **2 of whom retire next year**, and the legacy core cannot sustain regulator-mandated **instant-payment volumes**.

CoreShift models the migration using:
- **Aggregate vs. Fixture Separation:** The 900,000-account population is represented via product-level aggregates (`900,000` total; `30` in Product 14) paired with ~96 representative synthetic test fixtures (including a **100% census** of all `30` accounts in Product 14).
- **Strangler-Fig Incremental Migration:** Replaces big-bang cutover with phased waves, 02:00 AM IST slice cutovers, and `< 5 minute` gateway rollback.
- **Software Quality Assurance:** Derived case-study metrics (`310` pre-release and `48` post-release defects in `220 KLOC` → `1.409` and `0.218` defects/KLOC, `86.59%` DRE) plus interactive QA test & defect tracking.
- **Basic COCOMO (Semi-Detached):** `1,200` vs `220 KLOC` (`81.67%` LOC reduction; `1,260.77` PM, `30.42` months, `41.45` avg staffing) and the LOC-ratio fallacy explanation.
- **RMMM Risk Management & Architecture:** Prioritizes the 2 retiring COBOL SMEs alongside 7 live-rendered Mermaid UML/Strangler-Fig diagrams.

---

## Technology Stack
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide React, Recharts, Mermaid
- **Backend:** Node.js, Express 4, TypeScript, Zod
- **Database:** SQLite + Prisma ORM (`database/schema.prisma`)
- **Security & Auth:** `bcrypt` password hashing, HMAC-SHA256 HTTP-only session cookies, DB-backed `UserSession` tracking, RBAC (`MIGRATION_ARCHITECT`, `QA_LEAD`, `AUDITOR`), login rate limiting, and double-submit CSRF protection
- **Testing & CI:** Vitest, Supertest, ESLint, GitHub Actions (`.github/workflows/ci.yml`)

---

## Architecture
- **Frontend (`apps/frontend/`):** React SPA with Light, Dark, and System CSS-token themes, `AuthContext`, `PreferencesContext` (locale-aware `en-IN`/`en-US` number & date formatting), and modular Settings panels.
- **Backend (`apps/backend/`):**
  - `engines/`: Independent `legacyEngine.ts` (COBOL `COMP-3` / `HALF_UP` / legacy quirk simulation) and `modernEngine.ts` (clean `HALF_EVEN` domain logic) sharing exact `BigInt` primitives in `money.ts`, compared by `reconciliationEngine.ts`.
  - `services/`: Collision-resistant `reconciliationService.ts` (atomic `SequenceCounter`), `cocomoService.ts`, `notificationService.ts`, and `docService.ts`.
  - `middleware/`: `authMiddleware.ts` (session DB + `requireRole`), `csrfMiddleware.ts` (Origin + Referer fallback + `X-CSRF-Token`), `rateLimitMiddleware.ts` (login throttling), and `errorHandler.ts` (sanitized production responses + Prisma error mapping).

---

## Security Implementation
1. **Authentication & Session Invalidation:** Passwords are hashed with `bcrypt` (10 rounds). Login issues an HMAC-SHA256 signed HTTP-only `coreshift_session` cookie tied to a DB `UserSession` UUID and `sessionVersion`. Changing password increments `sessionVersion` and revokes all prior sessions; users can revoke individual sessions or sign out everywhere.
2. **Role-Based Access Control (RBAC):**
   - `MIGRATION_ARCHITECT`: Full migration, parallel-run, accounts, QA, and risk permissions.
   - `QA_LEAD`: Parallel-run execution/simulation and QA test/defect management (`403` on accounts/risk mutations).
   - `AUDITOR`: Read-only access to dashboards, reports, and docs, plus personal settings/notifications (`403` on domain mutations).
3. **Brute-Force & CSRF Protection:** `POST /api/auth/login` enforces sliding-window rate limiting (`429` + `Retry-After`). Mutating routes validate `Origin` (with safe `Referer` fallback) and `X-CSRF-Token` using `crypto.timingSafeEqual`.
4. **Error Sanitization:** Internal database/runtime exceptions are logged server-side only and never exposed in API error payloads.

---

## Financial Reconciliation Methodology
- **Zero-Float `BigInt` Arithmetic:** All monetary values (`principalPaise`, interest, penalties, EOD balances) are stored and computed strictly in 64-bit integer paise (`BigInt`) and serialized over JSON as exact decimal strings (`serializePaise`).
- **Rounding Policies:** Supports `HALF_EVEN` (Banker's Rounding), `HALF_UP` (COBOL `ROUNDED`), and `TRUNCATE` via exact remainder division (`divideWithRounding`).
- **Zero-Paisa Tolerance Policy:** Default unexplained financial difference tolerance is **0 paise**. Any 1-paisa variance is flagged as `MISMATCH` (`ROUNDING_VARIANCE`) unless explicitly covered by authorized Rule `RBI-RND-01`.

---

## Setup & Startup Instructions

### Prerequisites
- Node.js `>= 20` and npm `>= 10`

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and populate your local values (never commit `.env`):
```bash
cp .env.example .env
```
| Variable | Purpose |
| :--- | :--- |
| `PORT` | Backend API port (default `4000`) |
| `NODE_ENV` | `development`, `test`, or `production` |
| `FRONTEND_ORIGIN` | Allowed CORS & CSRF origin (e.g., `http://localhost:5173`) |
| `DATABASE_URL` | SQLite path relative to `database/schema.prisma` (`file:./coreshift.db`) |
| `SESSION_SECRET` | Secret key for HMAC-SHA256 session signing (required in production) |
| `DEMO_ADMIN_EMAIL` | Seeded demo architect email (used by `database/seed.ts`) |
| `DEMO_ADMIN_PASSWORD` | Seeded demo architect password (used by `database/seed.ts`) |
| `DEMO_ADMIN_NAME` | Seeded demo architect display name |

### 3. Database Setup, Prisma Migration & Seeding
```bash
npm run db:generate
npm run db:migrate   # or `npm run db:deploy` in CI/production
npm run db:seed
```

### 4. Run Backend & Frontend
```bash
npm run dev           # Starts backend (:4000) and frontend (:5173) concurrently
npm run dev:backend   # Backend only
npm run dev:frontend  # Frontend only
```

### 5. Linting, Type Checking, Tests & Production Build
```bash
npm run lint          # ESLint across backend, frontend, and tests
npm run typecheck     # TypeScript strict --noEmit checks
npm test              # Vitest unit, financial precision, security, RBAC & DB tests
npm run build         # Production TypeScript & Vite bundle build
```
