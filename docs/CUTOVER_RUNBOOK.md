# 02:00 AM Cutover & Rollback Runbook
**Case Study No. 13 — CoreShift**

> **Target Execution Window:** `02:00 AM – 04:00 AM IST` (Low-volume banking maintenance window, Strangler-Fig Product Slice).

## 1. Pre-Cutover Go/No-Go Gate (`T - 60 mins` / `01:00 AM IST`)
- [ ] **14 consecutive nights** of parallel-run parity with **0 unexplained paisa mismatches** for the target product slice.
- [ ] **Product 14 (30 accounts)** verified 30/30 if included in the slice.
- [ ] Database snapshot taken and checksum verified (`coreshift-pre-cutover-snap`).
- [ ] On-call team confirmed: Release Lead, DBA, Strangler Gateway SRE, QA Lead, SME-3/SME-4.

## 2. Step-by-Step 02:00 AM Execution Checklist

| Time (IST) | Step | Command / Action | Verification Checkpoint |
| :--- | :--- | :--- | :--- |
| `02:00` | Freeze batch writes | Pause scheduled EOD COBOL JCL slice for target product | Zero active COBOL write locks |
| `02:05` | Final shadow sync | Run final incremental delta sync & verify GL trial balance | Opening balance sum diff == `0 paise` |
| `02:12` | Flip Strangler route | Update Strangler-Fig Gateway route weight: `COBOL=0%, MODERN=100%` for target slice | Gateway returns HTTP 200; COBOL read-only standby |
| `02:18` | Canary smoke test | Execute 5 synthetic instant-payment & interest/penalty probes | Response `< 120 ms`; exact 0p ledger parity |
| `02:30` | Live monitoring | Observe UPI/IMPS throughput, error rates, and ledger checksums for 30 mins | `0` 5xx errors; `0` reconciliation alerts |
| `03:00` | Cutover sign-off | Release Lead & Audit Officer sign Go-Live log | Slice promoted to Production Modern Core |

## 3. Mandatory Rollback Triggers (Execute Within 5 Minutes)
Trigger immediate rollback if **any** of the following occur:
1. Any unexplained EOD balance or trial-balance discrepancy **>= 1 paisa**.
2. Payment gateway p99 latency exceeds **500 ms** for > 2 consecutive minutes or 5xx rate > **0.5%**.
3. Unhandled exception in interest or penalty accrual engine.

## 4. Instant Rollback Procedure (`< 5 mins`)
1. Revert Strangler-Fig Gateway routing flag for the slice: `MODERN=0%, COBOL=100%`.
2. Replay queued idempotent transaction events from the cutover journal into COBOL standby.
3. Verify GL trial balance parity (`0 paise` delta) and notify Cooperative Operations Desk.
