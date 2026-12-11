import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  HeadingLevel,
  ImageRun,
  Packer,
  PageBreak,
  PageNumber,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '../..');
const SHOTS_DIR = path.join(ROOT, 'deliverables/screenshots');
const OUT_DIR = path.join(ROOT, 'deliverables');

function p(text: string, opts: { bold?: boolean; italic?: boolean; size?: number; color?: string; spaceAfter?: number; align?: (typeof AlignmentType)[keyof typeof AlignmentType] } = {}) {
  return new Paragraph({
    alignment: opts.align ?? AlignmentType.LEFT,
    spacing: { after: opts.spaceAfter ?? 120, line: 276 },
    children: [
      new TextRun({
        text,
        font: 'Inter',
        bold: opts.bold ?? false,
        italics: opts.italic ?? false,
        size: opts.size ?? 21,
        color: opts.color ?? '111111',
      }),
    ],
  });
}

function h1(text: string) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 280, after: 140 },
    children: [
      new TextRun({
        text,
        font: 'Inter',
        bold: true,
        size: 30,
        color: '111111',
      }),
    ],
  });
}

function h2(text: string) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 200, after: 100 },
    children: [
      new TextRun({
        text,
        font: 'Inter',
        bold: true,
        size: 24,
        color: '2563EB',
      }),
    ],
  });
}

function bullet(text: string) {
  return new Paragraph({
    bullet: { level: 0 },
    spacing: { after: 80, line: 260 },
    children: [
      new TextRun({
        text,
        font: 'Inter',
        size: 20,
        color: '222222',
      }),
    ],
  });
}

function makeTable(headers: string[], rows: string[][]): Table {
  const border = { style: BorderStyle.SINGLE, size: 4, color: 'DDDDDD' };
  const borders = { top: border, bottom: border, left: border, right: border };

  const headerRow = new TableRow({
    tableHeader: true,
    children: headers.map(
      (h) =>
        new TableCell({
          borders,
          shading: { fill: 'F5F6F8' },
          margins: { top: 90, bottom: 90, left: 110, right: 110 },
          children: [p(h, { bold: true, size: 19, spaceAfter: 0 })],
        })
    ),
  });

  const bodyRows = rows.map(
    (row) =>
      new TableRow({
        children: row.map(
          (cell) =>
            new TableCell({
              borders,
              margins: { top: 80, bottom: 80, left: 110, right: 110 },
              children: [p(cell, { size: 18, spaceAfter: 0, color: '333333' })],
            })
        ),
      })
  );

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [headerRow, ...bodyRows],
  });
}

function screenshotBlock(filename: string, caption: string): Paragraph[] {
  const fullPath = path.join(SHOTS_DIR, filename);
  if (!fs.existsSync(fullPath)) {
    return [p(`[Screenshot placeholder: ${caption} — ${filename} not found]`, { italic: true, color: '777777' })];
  }
  const buf = fs.readFileSync(fullPath);
  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 140, after: 60 },
      children: [
        new ImageRun({
          type: 'png',
          data: buf,
          transformation: { width: 540, height: 338 },
        }),
      ],
    }),
    p(caption, { italic: true, size: 18, color: '555555', align: AlignmentType.CENTER, spaceAfter: 180 }),
  ];
}

async function generateDocx() {
  const children: Array<Paragraph | Table> = [
    // 1. TITLE PAGE
    p('[UNIVERSITY LOGO PLACEHOLDER — ITM SKILLS UNIVERSITY / SCHOOL OF FUTURE TECH]', {
      bold: true,
      size: 20,
      color: '777777',
      align: AlignmentType.CENTER,
      spaceAfter: 360,
    }),
    p('SOFTWARE ENGINEERING & PROJECT MANAGEMENT (B.Tech CSE, Semester III)', {
      bold: true,
      size: 22,
      color: '2563EB',
      align: AlignmentType.CENTER,
      spaceAfter: 160,
    }),
    p('CASE STUDY NO. 13: PROJECT REPORT', {
      bold: true,
      size: 26,
      align: AlignmentType.CENTER,
      spaceAfter: 200,
    }),
    p('CoreShift — Migrating a 1.2 Million-Line COBOL Core Banking System', {
      bold: true,
      size: 40,
      align: AlignmentType.CENTER,
      spaceAfter: 260,
    }),
    p(
      'An Academic Demonstration of Legacy Reengineering, Strangler-Fig Architecture, Dual-Engine Integer-Paisa Parallel-Run Reconciliation, COCOMO Estimation, QA Metrics, and RMMM Risk Management',
      { italic: true, size: 22, color: '555555', align: AlignmentType.CENTER, spaceAfter: 480 }
    ),
    makeTable(
      ['Submission Field', 'Details (Fill Before Institutional Submission)'],
      [
        ['Student Name', '[Student Name Placeholder]'],
        ['Enrollment / Roll Number', '[Roll Number Placeholder]'],
        ['Programme & Semester', 'B.Tech CSE — Semester III'],
        ['Course Title', 'Software Engineering & Project Management'],
        ['Faculty Guide', '[Faculty Guide Placeholder]'],
        ['Simulation Notice', 'Educational software demonstration using synthetic banking fixtures only.'],
      ]
    ),
    new Paragraph({ children: [new PageBreak()] }),

    // 2. ABSTRACT
    h1('2. Abstract'),
    p(
      'CoreShift addresses Case Study No. 13: migrating a cooperative bank’s 1989–2004 COBOL core banking system (1,200 KLOC) serving 900,000 accounts across 14 product types to a modern 220 KLOC architecture. With only four remaining subject-matter experts (two retiring next year) and regulator-mandated instant-payment volumes, a single big-bang cutover presents unacceptable financial risk. CoreShift implements an educational Strangler-Fig migration and parallel-run reconciliation workbench featuring two independent calculation engines operating strictly in integer paise (BigInt), enforcing zero unexplained financial variance, executing stratified sampling plus 100% census coverage of Product 14 (30 accounts), computing Basic Semi-Detached COCOMO estimates, evaluating defect removal efficiency (86.59%), and managing RMMM risks.'
    ),

    // 3. INTRODUCTION
    h1('3. Introduction'),
    p(
      'Legacy core banking platforms built between 1989 and 2004 remain reliable at daily batch processing yet pose severe maintainability and scalability risks. In Case Study No. 13, the cooperative bank must replace its 1.2 million-line COBOL core while proving mathematically that interest, penalties, and end-of-day (EOD) balances match the legacy ledger down to the single paisa across 900,000 accounts.'
    ),

    // 4. PROBLEM STATEMENT
    h1('4. Problem Statement'),
    p(
      'The cooperative bank’s legacy COBOL system works operationally but suffers from three critical constraints: (1) institutional knowledge concentration in only four experts, two of whom retire next year; (2) inability to sustain regulator-mandated instant-payment volumes; and (3) undocumented 1989–2004 edge-case rules across 14 product types—including a 14th product type with only 30 accounts—where even a 1-paisa divergence across 900,000 accounts creates a reconciliation and regulatory crisis.'
    ),

    // 5. OBJECTIVES
    h1('5. Objectives'),
    bullet('Classify the migration as software reengineering (reverse engineering, restructuring, forward engineering) using an incremental Strangler-Fig path instead of big-bang cutover.'),
    bullet('Build two independent calculation engines in exact integer paise (BigInt) and prove 0-paisa unexplained variance reconciliation.'),
    bullet('Design a stratified regression strategy covering 900,000 accounts across 14 products, including 100% census testing of Product 14 (30 accounts).'),
    bullet('Compute Basic Semi-Detached COCOMO effort, duration, and staffing for 220 KLOC vs 1,200 KLOC and explain the LOC-ratio fallacy.'),
    bullet('Analyze comparable defect metrics (310 pre-release, 48 post-release in 220 KLOC) and assess banking acceptability.'),
    bullet('Establish an RMMM Risk Register prioritizing the retirement of two legacy experts and a 02:00 AM executable cutover & rollback runbook.'),

    // 6. EXISTING SYSTEM ANALYSIS
    h1('6. Existing System Analysis (1989–2004 COBOL Core)'),
    makeTable(
      ['Case Study Attribute', 'Verified Source Fact'],
      [
        ['Implementation Period & Language', '1989–2004 COBOL Monolith'],
        ['Codebase Size', '1,200 KLOC (1.2 Million Lines)'],
        ['Account Universe', '900,000 accounts across 14 product types'],
        ['14th Product Type', 'Exactly 30 accounts (rare heritage scheme)'],
        ['Expert Headcount', '4 people total; 2 retiring next year'],
        ['Regulatory Gap', 'Cannot sustain instant-payment throughput mandates'],
      ]
    ),

    // 7. PROPOSED SYSTEM
    h1('7. Proposed System (CoreShift Workbench)'),
    p(
      'CoreShift demonstrates a decoupled React + TypeScript + Express + Prisma/SQLite migration management and parallel-run verification platform. It avoids floating-point currency math entirely by operating on 64-bit integer paise (BigInt) and routes migration slices incrementally via a Strangler-Fig API Gateway.'
    ),

    // 8. FEASIBILITY AND REQUIREMENTS
    h1('8. Feasibility Study & Requirements Engineering'),
    p('Technical Feasibility: Proven through deterministic integer-paisa calculation engines and automated Vitest parity suites.'),
    p('Operational Feasibility: Addresses SME retirement via prioritized Month 1–4 knowledge capture interviews before retirement milestones.'),
    p('Economic & Regulatory Feasibility: Prevents costly post-cutover ledger errors via mandatory zero-paisa parallel-run gates.'),

    // 9. SRS
    h1('9. Software Requirements Specification (SRS Summary)'),
    makeTable(
      ['Req ID', 'Category', 'Requirement Description'],
      [
        ['FR-01', 'Security / Auth', 'bcrypt login, HTTP-only signed cookies, CSRF tokens, protected routes.'],
        ['FR-02', 'Parallel Run', 'Independent Legacy COBOL & Modern CoreShift engines on identical inputs.'],
        ['FR-03', 'Precision', '0-paisa unexplained tolerance; 1-paisa variance flagged unless authorized rule RBI-RND-01 applies.'],
        ['FR-04', 'Sampling', '14 products summing to 900,000 accounts; 100% census (30/30) for Product 14.'],
        ['FR-05', 'QA & COCOMO', 'Compute 1.409 / 0.218 defects/KLOC, 86.59% DRE, and Basic COCOMO semi-detached metrics.'],
        ['NFR-01', 'Financial Safety', 'Zero IEEE-754 floats for currency; all calculations use BigInt paise.'],
      ]
    ),

    // 10. REENGINEERING METHODOLOGY
    h1('10. Reengineering & Strangler-Fig Methodology'),
    p(
      'Rather than a single big-bang replacement, CoreShift applies the Strangler-Fig pattern across five waves: (0) Reverse Engineering & SME Knowledge Capture; (1) Strangler Gateway Placement; (2) Shadow Parallel Run with 0-paisa gating; (3) 02:00 AM Product-Slice Cutover; and (4) Legacy COBOL Module Retirement.'
    ),

    // 11. SYSTEM ARCHITECTURE
    h1('11. System Architecture'),
    p(
      'The target 220 KLOC architecture separates presentation (React/Vite), gateway routing, independent domain calculation engines, shadow reconciliation persistence (Prisma/SQLite), and architecture/documentation artifacts.'
    ),

    // 12. UML DIAGRAMS
    h1('12. UML & Architecture Diagrams'),
    p(
      'All seven diagrams are stored as versioned Mermaid sources in docs/diagrams/ and rendered live in the CoreShift Architecture Centre: (1) Use-Case Diagram (01-use-case.mmd), (2) Class Diagram (02-class.mmd), (3) Sequence Diagram (03-sequence.mmd), (4) Activity Diagram (04-activity.mmd), (5) Component Diagram (05-component.mmd), (6) Parallel-Run Deployment Diagram (06-deployment.mmd), and (7) Strangler-Fig Migration Flow (07-strangler-fig.mmd).'
    ),

    // 13. DATABASE DESIGN
    h1('13. Database Design (SQLite + Prisma)'),
    makeTable(
      ['Table / Model', 'Purpose'],
      [
        ['User', 'Authenticated migration engineers (bcrypt passwordHash).'],
        ['BankingProduct', '14 banking product types summing to 900,000 accounts (PROD-14 = 30).'],
        ['SyntheticAccount', 'Representative synthetic fixtures (96 accounts incl. all 30 P14 accounts, BigInt paise).'],
        ['ParallelRunBatch & ReconciliationResult', 'Immutable batch metadata and per-account Legacy vs Modern comparisons.'],
        ['QaTestCase & QaDefect', 'Interactive Unit, Integration, System, Acceptance tests and defect tracker.'],
        ['RiskItem & KnowledgeCaptureTask', 'Ranked RMMM risk register and retiring SME handover tasks.'],
      ]
    ),

    // 14. PARALLEL-RUN TESTING METHODOLOGY
    h1('14. Parallel-Run Testing Methodology & Tolerance Justification'),
    p(
      'Both engines accept identical synthetic account DTOs (principalPaise, annualRateBps, accrualDays, minBalancePaise, penaltyAmountPaise, status, roundingPolicy). Legacy simulates COBOL 1989–2004 COMP-3 fixed-point ROUNDED (HALF_UP) and undocumented heritage patches; Modern executes clean domain logic with HALF_EVEN rounding. Default tolerance is 0 paise unexplained variance. A 1-paisa difference is NOT automatically accepted—it is flagged as ROUNDING_VARIANCE unless explicitly authorized by Rule RBI-RND-01 at an exact 0.50-paisa midpoint.'
    ),

    // 15. REGRESSION TESTING
    h1('15. Stratified Regression Testing Strategy'),
    p(
      'Across 900,000 accounts and 14 products: Products 01–13 (899,970 accounts) are covered via proportionate stratified sampling enriched with edge cases (exact minimum balance, 1 paisa below threshold, dormant freeze, overdraft surcharge, 0.50p midpoint), while Product 14 (30 accounts) receives 100% census testing.'
    ),

    // 16. COCOMO CALCULATIONS
    h1('16. Basic COCOMO Estimation (Semi-Detached Mode)'),
    p('Theoretical Basic COCOMO Estimate (Not an approved staffing commitment): Effort = 3.0 × (KLOC)^1.12, Duration = 2.5 × (Effort)^0.35, Staffing = Effort / Duration.'),
    makeTable(
      ['System Baseline', 'Size (KLOC)', 'Effort (Person-Months)', 'Duration (Months)', 'Avg Staffing'],
      [
        ['Target Modern Core', '220', '1,260.77 PM', '30.42 Months', '41.45 Engineers'],
        ['Legacy COBOL Reference', '1,200', '8,429.55 PM', '59.15 Months', '142.51 Engineers'],
        ['LOC Reduction', '81.67%', '—', '—', '—'],
      ]
    ),
    p(
      'Why 81.67% Fewer Lines Does Not Mean 82% Less Work: COBOL verbosity inflates legacy KLOC without increasing domain complexity; reverse engineering 1989–2004 rules from 4 SMEs (2 retiring), building dual-engine reconciliation harnesses, data cleansing across 900,000 accounts, and instant-payment compliance require substantial fixed effort independent of target LOC.'
    ),

    // 17. QUALITY METRICS
    h1('17. Software Quality Assurance Metrics'),
    makeTable(
      ['Metric (Given: 310 Pre-Release, 48 Post-Release, 220 KLOC)', 'Formula', 'Result'],
      [
        ['Pre-Release Defect Density', '310 / 220', '1.409 defects / KLOC'],
        ['Post-Release Defect Density', '48 / 220', '0.218 defects / KLOC'],
        ['Defect Removal Efficiency (DRE)', '310 / (310 + 48) × 100', '86.59%'],
      ]
    ),
    p(
      'Banking Acceptability Judgement: 86.59% DRE leaving 48 post-release defects (0.218/KLOC) is NOT acceptable for core banking ledger calculation without automated parallel-run zero-paisa gating before cutover.'
    ),

    // 18. RISK ANALYSIS
    h1('18. Risk Analysis & RMMM Register'),
    makeTable(
      ['ID', 'Risk', 'P×I Score', 'Priority', 'Key RMMM Action'],
      [
        ['RSK-01', 'Retirement of 2 of 4 legacy COBOL experts', '25 (5×5)', 'CRITICAL', 'Month 1–4 structured SME-1/SME-2 rule extraction & advisory retainer.'],
        ['RSK-02', 'Financial divergence (>=1p across 900k accts)', '20 (4×5)', 'CRITICAL', 'BigInt paise dual engines + 0-paisa cutover block gate.'],
        ['RSK-04', 'Product 14 heritage anomalies (30 accts)', '16 (4×4)', 'CRITICAL', '100% census parity verification for 14 consecutive nights.'],
        ['RSK-03', '02:00 AM production cutover failure', '15 (3×5)', 'HIGH', 'Strangler-Fig slice cutover + <5m automated gateway rollback.'],
      ]
    ),

    // 19. IMPLEMENTATION DETAILS
    h1('19. Implementation Details'),
    p(
      'Implemented as an npm workspaces TypeScript monorepo: apps/backend (Express, Zod, bcrypt, HMAC HTTP-only cookies, CSRF protection, legacyEngine.ts, modernEngine.ts, reconciliationEngine.ts), apps/frontend (React 19, Tailwind CSS v4, Recharts, Mermaid), database/ (Prisma + SQLite coreshift.db), and tests/ (Vitest + Supertest).'
    ),

    // 20. APPLICATION SCREENSHOTS
    new Paragraph({ children: [new PageBreak()] }),
    h1('20. Application Screenshots (Live Running Build)'),
    ...screenshotBlock('01-login.png', 'Figure 1: CoreShift Authentication Page (/login) — HTTP-only cookie + bcrypt login.'),
    ...screenshotBlock('02-overview.png', 'Figure 2: CoreShift Overview Dashboard (/) — Exact blueprint layout, KPIs, Reconciliation Trend & Migration Health.'),
    ...screenshotBlock('03-parallel-run.png', 'Figure 3: Parallel-Run Testing & Single-Account 1-Paisa Simulator (/parallel-run).'),
    ...screenshotBlock('04-accounts.png', 'Figure 4: 14 Banking Product Types (900,000 aggregate; 30/30 in Product 14) (/accounts).'),
    ...screenshotBlock('05-qa.png', 'Figure 5: Software Quality Assurance Metrics & Defect Tracker (/qa).'),
    ...screenshotBlock('06-architecture.png', 'Figure 6: System Architecture & Live Mermaid Strangler-Fig Diagram (/architecture).'),
    ...screenshotBlock('07-estimation.png', 'Figure 7: Interactive Basic COCOMO Semi-Detached Calculator (/estimation).'),
    ...screenshotBlock('08-risks.png', 'Figure 8: RMMM Risk Register & Retiring SME Knowledge Capture (/risk-management).'),
    ...screenshotBlock('09-documentation.png', 'Figure 9: Documentation Centre (/documentation).'),

    // 21. CUTOVER AND ROLLBACK PLAN
    h1('21. 02:00 AM Cutover & Rollback Plan'),
    p(
      'Executed during the 02:00–04:00 AM IST window per product slice after 14 consecutive clean parallel-run nights: (02:00) pause COBOL EOD write slice; (02:05) verify 0-paisa opening trial balance; (02:12) flip Strangler Gateway route to 100% Modern; (02:18) execute canary probes (<120 ms, 0p variance); (03:00) sign off. If any >=1p variance or >0.5% 5xx error occurs, gateway routes revert to warm COBOL within 5 minutes.'
    ),

    // 22. RESULTS AND DISCUSSION
    h1('22. Results and Discussion'),
    p(
      'On the seeded synthetic dataset (96 representative accounts including all 30 Product 14 accounts), Baseline Parallel Run PR-BATCH-001 accurately detected 7 legacy divergences (92.71% initial parity, ₹43.39 net variance): 1-paisa midpoint rounding drift (SYN-P02-MIDPT), off-by-one penalty boundary (SYN-P01-0002), dormant accrual leak, truncation patches, and two 360-day basis accounts in Product 14. Once quirks were remediated and Rule RBI-RND-01 applied, automated integration tests confirmed 0 unexplained mismatches. All 7 Vitest unit and integration tests passed.'
    ),

    // 23. CONCLUSION
    h1('23. Conclusion'),
    p(
      'CoreShift demonstrates that safely migrating a 1.2M-line COBOL core banking system depends not on rewriting lines quickly, but on rigorous requirements recovery before expert retirement, exact integer-paisa parallel-run verification, stratified + Product-14 census testing, and disciplined Strangler-Fig cutover with deterministic rollback.'
    ),

    // 24. FUTURE SCOPE
    h1('24. Future Scope'),
    bullet('Integrate an automated COBOL AST parser to extract copybook schemas directly into TypeScript DTOs.'),
    bullet('Add high-volume load benchmarking simulating peak regulator-mandated UPI/IMPS instant-payment bursts.'),
    bullet('Extend parallel-run shadow replay to multi-currency FX and automated GL reconciliation ledgers.'),

    // 25. REFERENCES
    h1('25. References'),
    bullet('Hughes, B., & Cotterell, M. Software Project Management (Prescribed Text).'),
    bullet('Sommerville, I. Software Engineering (Prescribed Text).'),
    bullet('ITM Skills University, School of Future Tech — Case Study No. 13: CoreShift (SEPM, B.Tech CSE Semester III).'),

    // 26. SEMESTER III SYLLABUS MAPPING
    new Paragraph({ children: [new PageBreak()] }),
    h1('26. Semester III SEPM Syllabus Mapping'),
    makeTable(
      ['Module', 'Prescribed Syllabus Topics', 'CoreShift Implementation & Documentation'],
      [
        [
          'Module I: Introduction to Software Engineering (CO1)',
          'Nature of Software, Software Crisis, Software Engineering Principles, Software Characteristics, SDLC, Waterfall, Incremental, Spiral, Prototype, Agile Models',
          'Reengineering Plan & SRS classify the 1989–2004 COBOL legacy crisis and justify Incremental + Agile Strangler-Fig over big-bang Waterfall.',
        ],
        [
          'Module II: Requirements Engineering (CO2)',
          'Requirement Engineering Process, Functional & Non-functional Requirements, Elicitation Techniques, Requirement Analysis, SRS, Feasibility Study, Validation, Management',
          'SRS.md, RECOVERED_REQUIREMENTS.md, and Knowledge Capture Tracker for the 4 experts (2 retiring).',
        ],
        [
          'Module III: Software Design',
          'Design Concepts, Cohesion & Coupling, Modular Design, Architectural Design, OOD, UML Introduction, Use Case, Class, Sequence, Activity, State, Deployment Diagrams',
          'Decoupled Legacy & Modern calculation engines, Strangler-Fig Gateway, and 7 rendered Mermaid diagrams in Architecture Centre.',
        ],
        [
          'Module IV: Software Testing & QA',
          'Verification & Validation, Unit, Integration, System, Acceptance, White Box, Black Box, Regression Testing, Test Case Design, SQA, Software Metrics, Software Maintenance',
          'Parallel-Run Module (0p tolerance), QA Module (1.409, 0.218/KLOC, 86.59% DRE), and Vitest suite (tests/*.test.ts).',
        ],
        [
          'Module V: Software Project Management',
          'PM Fundamentals, Planning, WBS, Scheduling, Gantt Chart, PERT & CPM, Cost Estimation (COCOMO), Risk Management, Configuration Management, Git, Agile/Scrum, Sprint Planning, Project Documentation & Presentation',
          'COCOMO Estimation Module (1,200 vs 220 KLOC), RMMM Risk Register, Git version control, Documentation Centre, DOCX/PDF Report & 6-slide PPTX.',
        ],
      ]
    ),
  ];

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: { top: 1080, right: 1080, bottom: 1080, left: 1080 },
          },
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({ text: 'CoreShift | Case Study No. 13   •   Page ', font: 'Inter', size: 16, color: '777777' }),
                  new TextRun({ children: [PageNumber.CURRENT], font: 'Inter', size: 16, color: '777777' }),
                ],
              }),
            ],
          }),
        },
        children,
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  const docxPath = path.join(OUT_DIR, 'CoreShift_CaseStudy13_Report.docx');
  fs.writeFileSync(docxPath, buffer);
  console.log('Generated DOCX:', docxPath);
}

function generatePrintableHtml() {
  const shotImg = (filename: string, caption: string) => {
    const full = path.join(SHOTS_DIR, filename);
    if (!fs.existsSync(full)) return '';
    const b64 = fs.readFileSync(full).toString('base64');
    return `<figure><img src="data:image/png;base64,${b64}" alt="${caption}"/><figcaption>${caption}</figcaption></figure>`;
  };

  const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8"/>
<title>CoreShift — Case Study No. 13 Academic Report</title>
<style>
  @page { size: A4; margin: 18mm 16mm; }
  body { font-family: 'Inter', -apple-system, sans-serif; color: #111111; line-height: 1.55; font-size: 10.5pt; }
  .cover { text-align: center; padding: 36px 20px; page-break-after: always; }
  .badge { display: inline-block; padding: 4px 12px; border-radius: 999px; background: #F5F6F8; color: #2563EB; font-weight: 600; font-size: 9pt; }
  h1.title { font-size: 24pt; margin: 18px 0 8px; }
  h2 { font-size: 13pt; color: #111111; border-bottom: 1.5px solid #EEEEEE; padding-bottom: 4px; margin-top: 22px; page-break-after: avoid; }
  h3 { font-size: 11pt; color: #2563EB; margin-top: 14px; }
  table { width: 100%; border-collapse: collapse; margin: 10px 0 16px; font-size: 9pt; }
  th, td { border: 1px solid #DDDDDD; padding: 6px 8px; text-align: left; vertical-align: top; }
  th { background: #F5F6F8; font-weight: 700; }
  figure { margin: 14px 0; text-align: center; page-break-inside: avoid; }
  figure img { max-width: 96%; border: 1px solid #EEEEEE; border-radius: 8px; }
  figcaption { font-size: 8.5pt; color: #666666; margin-top: 4px; font-style: italic; }
  .note { background: #F5F6F8; border-left: 3px solid #2563EB; padding: 8px 12px; font-size: 9.5pt; margin: 10px 0; }
  .page-break { page-break-before: always; }
</style>
</head>
<body>
  <div class="cover">
    <p style="color:#777;font-weight:700;">[UNIVERSITY LOGO PLACEHOLDER — ITM SKILLS UNIVERSITY / SCHOOL OF FUTURE TECH]</p>
    <span class="badge">Software Engineering &amp; Project Management • B.Tech CSE Semester III</span>
    <h1 class="title">CoreShift — Migrating a 1.2 Million-Line COBOL Core Banking System</h1>
    <p style="color:#555;font-size:11pt;">Case Study No. 13 • Comprehensive Engineering Report</p>
    <table style="margin-top:36px;">
      <tr><th>Student Name</th><td>[Student Name Placeholder]</td></tr>
      <tr><th>Enrollment / Roll No.</th><td>[Roll Number Placeholder]</td></tr>
      <tr><th>Course &amp; Semester</th><td>Software Engineering &amp; Project Management (B.Tech CSE, Semester III)</td></tr>
      <tr><th>Faculty Guide</th><td>[Faculty Guide Placeholder]</td></tr>
      <tr><th>Disclaimer</th><td>Educational simulation using synthetic banking fixtures only; no live COBOL infrastructure or real transactions.</td></tr>
    </table>
  </div>

  <h2>1–5. Abstract, Introduction, Problem Statement &amp; Objectives</h2>
  <p>A cooperative bank runs a 1989–2004 COBOL core banking system (<strong>1,200 KLOC</strong>) servicing <strong>900,000 accounts</strong> across <strong>14 product types</strong>, understood by only <strong>4 experts (2 retiring next year)</strong>, and incapable of supporting regulator-mandated instant-payment volumes. CoreShift demonstrates a safe <strong>Strangler-Fig</strong> migration to a <strong>220 KLOC</strong> modern stack validated by dual-engine integer-paisa (<code>BigInt</code>) parallel-run testing with <strong>0 paise unexplained variance</strong>.</p>

  <h2>6–9. Existing vs Proposed System, Feasibility &amp; SRS</h2>
  <table>
    <tr><th>Parameter</th><th>Given Case Study Fact</th><th>CoreShift Implementation</th></tr>
    <tr><td>Legacy Size vs Target Size</td><td>1,200 KLOC → 220 KLOC (81.67% LOC reduction)</td><td>Strangler-Fig incremental waves; decoupled Node/TS services</td></tr>
    <tr><td>Accounts &amp; Products</td><td>900,000 accounts across 14 products (P14 = 30 accounts)</td><td>14 products summing to 900,000; 100% census on P14 (30/30)</td></tr>
    <tr><td>Defect Benchmark</td><td>310 pre-release, 48 post-release (220 KLOC)</td><td>1.409 pre/KLOC, 0.218 post/KLOC, 86.59% DRE</td></tr>
  </table>

  <h2>10–13. Reengineering, Architecture, UML &amp; Database Design</h2>
  <p>Migration combines Reverse Engineering (COBOL copybooks + SME interviews), Restructuring, and Forward Engineering via a Strangler-Fig API Gateway. Seven Mermaid diagrams (Use Case, Class, Sequence, Activity, Component, Deployment, Strangler-Fig Flow) document the parallel-run topology backed by SQLite + Prisma.</p>

  <h2>14–15. Parallel-Run &amp; Stratified Regression Strategy</h2>
  <p>Independent <code>legacyEngine</code> and <code>modernEngine</code> compute interest, penalties, and EOD balances in integer paise. Default tolerance is <strong>0 paise unexplained difference</strong>; a 1-paisa midpoint variance is flagged unless matched to authorized Rule <code>RBI-RND-01</code>. Products 01–13 use stratified proportionate + boundary sampling; Product 14 uses 100% census testing (30/30).</p>

  <h2>16–17. COCOMO Calculations &amp; Quality Metrics</h2>
  <table>
    <tr><th>Metric / Baseline</th><th>Calculation</th><th>Value</th></tr>
    <tr><td>Target Modern (220 KLOC, Semi-Detached)</td><td>E = 3.0 × 220<sup>1.12</sup>; T = 2.5 × E<sup>0.35</sup></td><td>1,260.77 PM | 30.42 mo | 41.45 staff</td></tr>
    <tr><td>Legacy Reference (1,200 KLOC)</td><td>E = 3.0 × 1200<sup>1.12</sup>; T = 2.5 × E<sup>0.35</sup></td><td>8,429.55 PM | 59.15 mo | 142.51 staff</td></tr>
    <tr><td>Pre-Release / Post-Release Density &amp; DRE</td><td>310/220; 48/220; 310/(310+48)×100</td><td>1.409/KLOC | 0.218/KLOC | 86.59% DRE</td></tr>
  </table>
  <div class="note"><strong>LOC-Ratio Fallacy:</strong> An 81.67% line reduction does not cut work by 82% due to COBOL boilerplate, undocumented rule archaeology, dual-engine reconciliation harnesses, and regulatory hardening. 86.59% DRE is insufficient without 0-paisa parallel-run gating.</div>

  <h2>18–19 &amp; 21. Risk Analysis (RMMM), Implementation &amp; 02:00 AM Cutover</h2>
  <p>Top risks: <strong>RSK-01</strong> (2 of 4 COBOL experts retiring, score 25), <strong>RSK-02</strong> (1-paisa financial divergence, score 20), <strong>RSK-04</strong> (Product 14 anomalies, score 16), and <strong>RSK-03</strong> (02:00 AM cutover failure, score 15, mitigated by &lt;5-minute Strangler Gateway rollback).</p>

  <div class="page-break"></div>
  <h2>20. Genuine Application Screenshots</h2>
  ${shotImg('01-login.png', 'Figure 1: Login Page (/login)')}
  ${shotImg('02-overview.png', 'Figure 2: Overview Dashboard (/) matching reference blueprint')}
  ${shotImg('03-parallel-run.png', 'Figure 3: Parallel-Run Reconciliation & Single-Account Simulator')}
  ${shotImg('04-accounts.png', 'Figure 4: 14 Banking Products & Product 14 Census (30/30)')}
  ${shotImg('05-qa.png', 'Figure 5: Quality Assurance Metrics & Defect Tracker')}
  ${shotImg('06-architecture.png', 'Figure 6: System Architecture & Live Mermaid Diagram')}
  ${shotImg('07-estimation.png', 'Figure 7: Basic COCOMO Semi-Detached Calculator')}
  ${shotImg('08-risks.png', 'Figure 8: RMMM Risk Register & Retiring SME Tracker')}
  ${shotImg('09-documentation.png', 'Figure 9: Documentation Centre')}

  <div class="page-break"></div>
  <h2>22–26. Results, Conclusion, Future Scope, References &amp; Syllabus Mapping</h2>
  <p>Baseline Parallel Run <code>PR-BATCH-001</code> caught all 7 injected legacy divergences across 96 synthetic fixtures; post-remediation verification achieved 0 mismatches and all 7 Vitest unit/integration tests passed.</p>
  <table>
    <tr><th>Module</th><th>Syllabus Topics</th><th>CoreShift Coverage</th></tr>
    <tr><td>Module I (CO1)</td><td>Nature of Software, Software Crisis, Principles, Characteristics, SDLC, Waterfall, Incremental, Spiral, Prototype, Agile</td><td>Legacy crisis analysis &amp; Incremental/Agile Strangler-Fig justification</td></tr>
    <tr><td>Module II (CO2)</td><td>RE Process, Functional/Non-functional, Elicitation, Analysis, SRS, Feasibility, Validation, Management</td><td>SRS.md, RECOVERED_REQUIREMENTS.md, SME retirement interviews</td></tr>
    <tr><td>Module III</td><td>Design Concepts, Cohesion &amp; Coupling, Modular/Architectural/OO Design, UML (Use Case, Class, Sequence, Activity, State, Deployment)</td><td>Decoupled engines, Strangler-Fig Architecture, 7 Mermaid UML diagrams</td></tr>
    <tr><td>Module IV</td><td>V&amp;V, Unit, Integration, System, Acceptance, White/Black Box, Regression, Test Case Design, SQA, Metrics, Maintenance</td><td>Parallel Run 0p comparator, QA Module (1.409, 0.218, 86.59%), Vitest</td></tr>
    <tr><td>Module V</td><td>PM Fundamentals, Planning, WBS, Scheduling, Gantt, PERT/CPM, COCOMO, Risk, Config/Git, Agile/Scrum, Sprints, Documentation, Presentation</td><td>COCOMO Module, RMMM Risk Register, Git, Docs, Report &amp; PPTX</td></tr>
  </table>
</body>
</html>`;

  const htmlPath = path.join(OUT_DIR, 'CoreShift_CaseStudy13_Report.html');
  fs.writeFileSync(htmlPath, html, 'utf8');
  console.log('Generated Printable HTML:', htmlPath);
}

generateDocx()
  .then(() => generatePrintableHtml())
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
