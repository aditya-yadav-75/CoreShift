# Parallel-Run Regression Test Strategy
**Case Study No. 13 — CoreShift**

## 1. Account Universe & Stratified Sampling Design
- **Total Customer Accounts:** **900,000 accounts** across **14 product types** (given fact).
- **14th Product Type (`PROD-14`):** Contains **30 accounts** (given fact). Because `30` is too small for statistical sampling without missing rare rules, **100% census testing (all 30 accounts)** is mandatory.
- **Products 01–13 (`899,970` accounts):** Tested via **stratified proportionate sampling** combined with **deliberate boundary/edge-case injection**:
  - Proportionate share per product category (Retail Savings, Payroll, Senior Citizen, Financial Inclusion, Current, Term Deposits, Recurring Deposits, Agri/MSME Credit, Staff, NRE).
  - Mandatory edge strata: exact minimum balance, 1 paisa below minimum balance, zero balance, negative/overdraft balance, dormant/frozen/closed status, half-paisa rounding midpoints, and high-value balances.

## 2. Numerical Tolerance Policy & Business Justification
- **Default Tolerance:** **Zero (0 paise) unexplained financial difference.**
- **Is a 1-paisa rounding difference acceptable?** **No, not automatically.** Any 1-paisa discrepancy must be **flagged as `MISMATCH`** unless an **explicitly documented and board/RBI-authorized rounding rule** (e.g., `RBI-RND-01`: Legacy COBOL `ROUNDED` `HALF_UP` vs Modern Banker's Rounding `HALF_EVEN` at an exact 0.50 paisa midpoint) accounts for it.
- **Justification:** Across 900,000 accounts, an unapproved 1-paisa drift breaks double-entry general ledger (GL) trial balance reconciliation and creates regulatory audit findings.

## 3. Quality Benchmark Assessment (Given Case Study Data)
Using the comparable 220 KLOC migration data (**310 pre-release**, **48 post-release** defects):
- **Pre-release Defect Density:** `310 / 220 = 1.409 defects/KLOC`
- **Post-release Defect Density:** `48 / 220 = 0.218 defects/KLOC`
- **Defect Removal Efficiency (DRE):** `310 / (310 + 48) × 100 = 86.59%`
- **Acceptability Verdict:** **Unacceptable as-is for core banking cutover.** Leaving 48 post-release defects in production financial logic is unacceptable; therefore CoreShift mandates automated parallel-run parity gating before any module leaves shadow mode.

## 4. Approval & Sign-Off Criteria
1. **100%** of Product 14 (30/30 accounts) pass 14 consecutive EOD parallel runs with **0 unexplained paise**.
2. **0** `CRITICAL` or `HIGH` open defects in calculation or penalty modules.
3. Written sign-off by QA Lead, Legacy SME Representative, and Cooperative Bank Audit Officer.
