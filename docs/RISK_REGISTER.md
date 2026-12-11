# Risk Register & RMMM Plan
**Case Study No. 13 — CoreShift**

## Ranked Risk Matrix (Probability 1–5 × Impact 1–5)

| Rank | ID | Risk Title | P | I | Score | Priority | Owner |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| 1 | `RSK-01` | Retirement of 2 of 4 legacy COBOL experts next year | 5 | 5 | **25** | CRITICAL | Program Manager & Tech Lead |
| 2 | `RSK-02` | Financial calculation divergence (>= 1 paisa across 900k accounts) | 4 | 5 | **20** | CRITICAL | Chief QA & Reconciliation Lead |
| 3 | `RSK-04` | Undocumented 1989–2004 rules in Product 14 (30 accounts) | 4 | 4 | **16** | CRITICAL | Data Engineering Lead |
| 4 | `RSK-03` | 02:00 AM production cutover failure or partial ledger corruption | 3 | 5 | **15** | HIGH | Release & SRE Lead |
| 5 | `RSK-05` | Instant-payment throughput bottleneck during dual-write | 3 | 4 | **12** | HIGH | Platform Architect |
| 6 | `RSK-06` | Unauthorized access or ledger tampering | 2 | 5 | **10** | HIGH | Security Officer |

## RMMM Summary (Mitigation, Monitoring, Management)
- **`RSK-01` (Retiring SMEs):**
  - *Mitigation:* Prioritize SME-1 (Q2 exit) & SME-2 (Q4 exit) in Month 1–4 structured code-walkthroughs and video-recorded rule extraction.
  - *Monitoring:* Track % of 14 product rulebooks signed off weekly against retirement countdown.
  - *Management/Contingency:* Lock post-retirement advisory retainer and freeze non-regulatory COBOL changes.
- **`RSK-02` (Financial Divergence):**
  - *Mitigation:* Independent Dual Engines in `BigInt` integer paise; 100% census on Product 14 + stratified sampling on Products 01–13.
  - *Monitoring:* Nightly mismatch count (Target: `0` unexplained).
  - *Management/Contingency:* Automated cutover block on any unexplained discrepancy >= 1 paisa.
- **`RSK-03` (Cutover Failure):**
  - *Mitigation:* Strangler-Fig product-slice migration at 02:00 AM IST instead of big-bang.
  - *Monitoring:* Real-time gateway latency, error rate, and GL checksum parity.
  - *Management/Contingency:* `< 5 minute` gateway route rollback to warm COBOL core.
