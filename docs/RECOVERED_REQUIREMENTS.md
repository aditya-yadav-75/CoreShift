# Recovered Requirements Document
**Case Study No. 13 — CoreShift**

## 1. Elicitation Strategy for the 4 Remaining COBOL Experts (2 Retiring Next Year)
Because the legacy core (1989–2004, 1,200 KLOC) is understood by only **four individuals**, **two of whom retire next year**, CoreShift pairs static COBOL code archaeology with time-boxed SME elicitation:
- **SME-1 (Retiring Q2 Next Year — Priority 1):** Principal COBOL Ledger Architect (1991). Owns Product 14 Heritage Scheme & 1998 penalty patches.
- **SME-2 (Retiring Q4 Next Year — Priority 1):** Senior Batch JCL & EOD Specialist (1995). Owns overnight EOD cutoffs & dormant-flag handling.
- **SME-3 (Retained):** Deposits & Term Interest Specialist. Owns `COMP-3` rounding & RBI interest rules.
- **SME-4 (Retained):** Credit & Overdraft Clearing Lead. Owns Kisan/MSME OD surcharges.

## 2. Undocumented Behaviours Recovered from Code & Interviews

| Req ID | COBOL Source Module | Recovered Behaviour | Action Taken |
| :--- | :--- | :--- | :--- |
| REC-REQ-01 | `INT-COMP3-SUB` | `ROUNDED` uses `HALF_UP` whereas modern specification uses `HALF_EVEN` (1-paisa diff at exact 0.50p). | Documented under authorized Rule `RBI-RND-01`; flagged unless waived. |
| REC-REQ-02 | `PENALTY-CHK` | 1998 patch checks `BALANCE <= MIN-BAL` instead of strict `<` for PROD-01. | Logged as `DEF-002`; compliance sign-off requested before cutover. |
| REC-REQ-03 | `OD-SURCHARGE` | Negative-balance overdraft penal interest applies 18.00% p.a. over 365 days. | Replicated identically in Modern Engine (`MOD-OD-02`). |
| REC-REQ-04 | `P14-HERITAGE` | 1996 patch applied `360`-day commercial divisor on specific PROD-14 accounts. | Isolated in Product 14 100% census (all 30 accounts). |
| REC-REQ-05 | `EOD-JCL-09` | 1999 defect failed to skip `DORMANT` flag in 1-day residual accrual subroutine. | Flagged as `DORMANT_ACCRUAL_LEAK` and corrected in shadow parity check. |

## 3. Open Questions Requiring SME-1 / SME-2 Sign-Off Before Retirement
1. Should `PROD-01` exact-minimum-balance (`₹1,000.00`) accounts retain the 1998 `<=` penalty or normalize to strict `<`?
2. Are the two `360`-day divisor accounts in `PROD-14` bound by grandfathered 1992 trustee contracts?
3. What is the exact EOD cutoff millisecond boundary for instant-payment settlement overlap at `23:59:59 IST`?
