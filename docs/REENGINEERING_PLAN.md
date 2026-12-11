# Reengineering & Strangler-Fig Migration Plan
**Case Study No. 13 — CoreShift**

## 1. Classification of Maintenance & Reengineering Work
Migrating a 1989–2004 COBOL core (1,200 KLOC) to a 220 KLOC modern stack combines **preventive/adaptive maintenance** (meeting instant-payment mandates and eliminating retiring-expert dependency) with **software reengineering**:

1. **Reverse Engineering:** Automated COBOL copybook/AST parsing, call-graph extraction, and structured rule-recovery interviews with the 4 remaining experts (prioritizing the 2 retiring next year).
2. **Restructuring:** Isolating entangled interest, penalty, dormant-account, and EOD routines into bounded domain services without changing external financial semantics.
3. **Forward Engineering:** Building clean, modular, integer-paisa services (220 KLOC target) supporting instant payments, automated tests, and observability.

## 2. Why Single Big-Bang Cutover is Rejected
A single big-bang cutover across **900,000 accounts** and **14 product types** is unacceptable because:
- Undocumented 1989–2004 patches (such as Product 14 heritage rules or `<=` vs `<` boundary checks) would surface simultaneously in live customer balances.
- A single paisa error across 900,000 accounts creates an immediate regulatory and public-trust crisis.
- Big-bang failure leaves no granular fallback other than a disruptive full-bank outage.

## 3. Strangler-Fig Incremental Sequence

| Wave | Scope | Routing Split | Gate Criteria |
| :--- | :--- | :--- | :--- |
| Wave 0 | SME Knowledge Capture & Code Archaeology | 100% Legacy COBOL | All 4 SMEs interviewed; P14 rules documented |
| Wave 1 | Strangler-Fig API Gateway Deployment | 100% Live COBOL + Shadow Gateway | Zero gateway latency regression (< 120 ms p99) |
| Wave 2 | Shadow Parallel Run (Interest, Penalty, EOD) | Dual Execution (Read/Verify Modern) | 0 unexplained paisa variance across stratified + P14 census |
| Wave 3 | Product-Slice Cutover (02:00 AM IST) | Product-by-product shift to Modern | 14 consecutive clean parallel-run nights per product |
| Wave 4 | Legacy COBOL Retirement | 100% Modern Core (220 KLOC) | Regulatory audit sign-off & archive freeze |

## 4. Rollback & Contingency
If any post-cutover checksum or EOD discrepancy triggers during a wave, the Strangler-Fig Gateway flips routing for that product slice back to the warm COBOL core in **under 5 minutes**.
