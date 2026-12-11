# COCOMO Project Estimation Report
**Case Study No. 13 — CoreShift**

> **Disclaimer:** Figures below represent a **theoretical Basic COCOMO (Semi-Detached) estimate** for academic and executive planning. They are **not** an approved staffing or budget commitment.

## 1. Given Inputs & Model Selection
- **Legacy COBOL System:** `1,200 KLOC`
- **Estimated New System:** `220 KLOC`
- **COCOMO Model & Mode:** Basic COCOMO, **Semi-Detached** (`a = 3.0`, `b = 1.12`, `c = 2.5`, `d = 0.35`)

## 2. Step-by-Step Mathematical Working

### A. LOC Reduction Ratio
$$\text{LOC Reduction} = \frac{1200 - 220}{1200} \times 100 = \mathbf{81.67\%}$$

### B. Target New System (`220 KLOC`)
- **Effort:** $E = 3.0 \times (220)^{1.12} = 3.0 \times 420.2555 = \mathbf{1,260.77\text{ Person-Months}}$
- **Development Time:** $T = 2.5 \times (1260.77)^{0.35} = 2.5 \times 12.1681 = \mathbf{30.42\text{ Months}}$
- **Average Staffing:** $S = \frac{1260.77}{30.42} = \mathbf{41.45\text{ Engineers}}$

### C. Legacy Reference Baseline (`1,200 KLOC`)
- **Effort:** $E = 3.0 \times (1200)^{1.12} = 3.0 \times 2809.8491 = \mathbf{8,429.55\text{ Person-Months}}$
- **Development Time:** $T = 2.5 \times (8429.55)^{0.35} = 2.5 \times 23.6609 = \mathbf{59.15\text{ Months}}$
- **Average Staffing:** $S = \frac{8429.55}{59.15} = \mathbf{142.51\text{ Engineers}}$

## 3. Board Explanation: Why 81.67% Fewer Lines Does Not Mean ~82% Less Work
1. **Language Verbosity vs. Domain Complexity:** COBOL requires verbose `DATA DIVISION`, `COPY`, and `PROCEDURE DIVISION` boilerplate. Rewriting in modern typed services shrinks syntax by 81.67% while every banking rule, tax exemption, and edge case remains intact.
2. **Requirements Archaeology:** Much of the real work is **discovering** undocumented 1989–2004 rules from 1.2M COBOL lines and 4 SMEs (2 retiring next year) before a single modern line is written.
3. **Parallel-Run & Reconciliation Harness:** Proving zero-paisa equivalence across 900,000 accounts requires independent dual engines, shadow gateways, data cleansing, and 14-product regression suites—effort that adds little to core banking KLOC.
4. **Cutover, Compliance & Instant Payments:** Regulatory instant-payment throughput hardening, 02:00 AM rehearsal runs, and rollback engineering are fixed project costs unaffected by LOC reduction.
