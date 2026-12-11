import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DOCS_DIR = path.resolve(__dirname, '../../../../docs');
const DIAGRAMS_DIR = path.join(DOCS_DIR, 'diagrams');

export interface DocCatalogItem {
  slug: string;
  title: string;
  filename: string;
  category: string;
  summary: string;
}

export const DOC_CATALOG: DocCatalogItem[] = [
  {
    slug: 'srs',
    title: 'Software Requirements Specification (SRS)',
    filename: 'SRS.md',
    category: 'Module II • Requirements',
    summary: 'IEEE-structured functional, non-functional, interface, and tolerance specifications.',
  },
  {
    slug: 'reengineering-plan',
    title: 'Reengineering & Strangler-Fig Plan',
    filename: 'REENGINEERING_PLAN.md',
    category: 'Module I & III • Migration',
    summary: 'Reverse engineering of 1,200 KLOC COBOL, refactoring, and incremental strangler-fig waves.',
  },
  {
    slug: 'test-strategy',
    title: 'Parallel-Run Test Strategy',
    filename: 'TEST_STRATEGY.md',
    category: 'Module IV • QA & Regression',
    summary: 'Stratified sampling across 900,000 accounts, Product 14 census (30 accounts), and 0-paisa tolerance.',
  },
  {
    slug: 'estimation-report',
    title: 'COCOMO Estimation Report',
    filename: 'ESTIMATION_REPORT.md',
    category: 'Module V • Estimation',
    summary: 'Basic Semi-Detached COCOMO workings (1,200 vs 220 KLOC) and board explanation of LOC-ratio fallacy.',
  },
  {
    slug: 'recovered-requirements',
    title: 'Recovered Requirements Document',
    filename: 'RECOVERED_REQUIREMENTS.md',
    category: 'Module II • Knowledge Capture',
    summary: 'Undocumented COBOL business rules recovered from source archaeology and 4 SME interviews.',
  },
  {
    slug: 'cutover-runbook',
    title: '02:00 AM Cutover & Rollback Runbook',
    filename: 'CUTOVER_RUNBOOK.md',
    category: 'Module V • Operations',
    summary: 'Minute-by-minute 02:00 IST cutover checklist, verification gates, and instant rollback triggers.',
  },
  {
    slug: 'risk-register',
    title: 'Risk Register & RMMM Plan',
    filename: 'RISK_REGISTER.md',
    category: 'Module V • Risk Management',
    summary: 'Scored risks covering 2-of-4 SME retirements, financial divergence, and cutover failure.',
  },
  {
    slug: 'syllabus-mapping',
    title: 'Semester III SEPM Syllabus Mapping',
    filename: 'SYLLABUS_MAPPING.md',
    category: 'Academic • Modules I–V',
    summary: 'Complete mapping of CoreShift artifacts and modules to all five Semester III SEPM units.',
  },
];

export interface DiagramCatalogItem {
  slug: string;
  title: string;
  filename: string;
  umlType: string;
  description: string;
}

export const DIAGRAM_CATALOG: DiagramCatalogItem[] = [
  {
    slug: 'strangler-fig',
    title: 'Strangler-Fig Migration Flow',
    filename: '07-strangler-fig.mmd',
    umlType: 'Architecture Flow',
    description: 'Incremental traffic shift from 1989–2004 COBOL core to modern services via Migration API Gateway.',
  },
  {
    slug: 'deployment',
    title: 'Parallel-Run Deployment Diagram',
    filename: '06-deployment.mmd',
    umlType: 'UML Deployment',
    description: 'Production parallel-run topology: Mainframe COBOL Core, Strangler Gateway, Modern Node/TS Services, Shadow Comparison Bus & SQLite/Ledger Store.',
  },
  {
    slug: 'use-case',
    title: 'CoreShift Use-Case Diagram',
    filename: '01-use-case.mmd',
    umlType: 'UML Use Case',
    description: 'Interactions among Migration Architect, QA Lead, Retiring COBOL SME, and Audit Reviewer.',
  },
  {
    slug: 'class-diagram',
    title: 'Domain & Engine Class Diagram',
    filename: '02-class.mmd',
    umlType: 'UML Class',
    description: 'BankingProduct, SyntheticAccount, LegacyCobolEngine, ModernCoreEngine, and ReconciliationResult.',
  },
  {
    slug: 'sequence',
    title: 'Parallel-Run Sequence Diagram',
    filename: '03-sequence.mmd',
    umlType: 'UML Sequence',
    description: 'Dual invocation of Legacy & Modern engines with 0-paisa comparator and mismatch escalation.',
  },
  {
    slug: 'activity',
    title: 'Reconciliation & Cutover Activity Diagram',
    filename: '04-activity.mmd',
    umlType: 'UML Activity',
    description: 'Decision workflow for stratified batch execution, 1-paisa rounding inspection, and cutover sign-off.',
  },
  {
    slug: 'component',
    title: 'System Component Diagram',
    filename: '05-component.mmd',
    umlType: 'UML Component',
    description: 'Decoupled frontend, Express API, Prisma persistence, independent engines, and Mermaid/DOCX docs.',
  },
];

export function listDocuments() {
  return DOC_CATALOG.map((item) => {
    const filePath = path.join(DOCS_DIR, item.filename);
    const exists = fs.existsSync(filePath);
    const content = exists ? fs.readFileSync(filePath, 'utf8') : '';
    return {
      ...item,
      exists,
      content,
    };
  });
}

export function getDocumentBySlug(slug: string) {
  const item = DOC_CATALOG.find((d) => d.slug === slug);
  if (!item) return null;
  const filePath = path.join(DOCS_DIR, item.filename);
  const content = fs.existsSync(filePath)
    ? fs.readFileSync(filePath, 'utf8')
    : `# ${item.title}\n\nDocument file pending generation.`;
  return {
    ...item,
    content,
  };
}

export function listDiagrams() {
  return DIAGRAM_CATALOG.map((item) => {
    const filePath = path.join(DIAGRAMS_DIR, item.filename);
    const source = fs.existsSync(filePath)
      ? fs.readFileSync(filePath, 'utf8')
      : 'flowchart LR\n  A[Diagram Pending] --> B[Milestone 7]';
    return {
      ...item,
      source,
    };
  });
}
