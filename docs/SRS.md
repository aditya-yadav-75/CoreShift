# Software Requirements Specification (SRS)
**Project:** CoreShift — Migrating a 1.2 Million-Line COBOL Core Banking System  
**Case Study:** Case Study No. 13 | Software Engineering & Project Management (B.Tech CSE, Semester III)

> **Educational Simulation Notice:** CoreShift is an academic demonstration platform using synthetic banking fixtures. It does not connect to live COBOL mainframes or process real banking transactions.

---

## 1. Introduction & Purpose
A cooperative bank operates a core banking system written in COBOL between **1989 and 2004** (**1,200 KLOC**) servicing **900,000 accounts** across **14 product types**. Only **4 subject-matter experts (SMEs)** understand the codebase, **2 of whom retire next year**, and the legacy architecture cannot support regulator-mandated **instant-payment volumes**. This SRS specifies the **CoreShift** migration & parallel-run reconciliation workbench (target modern core: **220 KLOC**, semi-detached mode).

## 2. Feasibility Summary
- **Technical Feasibility:** Achievable via incremental **Strangler-Fig** routing and deterministic integer-paisa (`BigInt`) domain services.
- **Operational Feasibility:** Mitigates knowledge loss through structured SME handover interviews before the two retirement dates and removes big-bang cutover risk via 02:00 AM incremental slices.
- **Economic & Regulatory Feasibility:** Protects against financial divergence across 900,000 accounts by enforcing zero unexplained paisa variance before retiring any legacy module.

## 3. Functional Requirements

| ID | Requirement | Module |
| :--- | :--- | :--- |
| FR-01 | Authenticate users via email/password (`bcrypt`), HTTP-only signed session cookies, and CSRF tokens. | Auth |
| FR-02 | Display Overview dashboard with 900,000 universe figures, reconciled KPIs, activity tabs, and trend chart. | Overview |
| FR-03 | Execute two independent calculation engines (Legacy COBOL & Modern CoreShift) on identical inputs for interest, penalties, and EOD balances. | Parallel Run |
| FR-04 | Flag any discrepancy >= 1 paisa unless explained by an explicitly authorized rounding rule (`RBI-RND-01`). | Parallel Run |
| FR-05 | Model 14 banking product types summing to 900,000 aggregate accounts with **exactly 30 accounts in Product 14**. | Accounts |
| FR-06 | Compute and display QA defect densities (`1.409` pre-release/KLOC, `0.218` post-release/KLOC) and DRE (`86.59%`). | QA |
| FR-07 | Provide interactive Basic COCOMO Semi-Detached calculator (`1,200 KLOC` vs `220 KLOC`) and LOC-ratio fallacy explanation. | Estimation |
| FR-08 | Maintain interactive RMMM Risk Register prioritizing the 2 retiring legacy SMEs and knowledge-capture tasks. | Risk Management |
| FR-09 | Render 7 UML & Strangler-Fig Mermaid diagrams and expose 8 exportable project documents. | Architecture & Docs |

## 4. Non-Functional Requirements
- **Monetary Precision:** Zero IEEE-754 floating-point arithmetic; all ledger calculations run in `BigInt` paise.
- **Security:** `bcrypt` password hashing, `httpOnly` + `sameSite: lax` cookies, Origin + CSRF token checks, Zod input validation.
- **Auditability:** All parallel-run batches persist immutable comparison outputs and discrepancy explanations in SQLite.
- **Maintainability:** Modular TypeScript workspace (`apps/frontend`, `apps/backend`, `database`, `docs`, `tests`).
