import PptxGenJS from 'pptxgenjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '../..');
const SHOTS_DIR = path.join(ROOT, 'deliverables/screenshots');
const OUT_PPTX = path.join(ROOT, 'deliverables/CoreShift_Presentation.pptx');

function addSlideFrame(slide: PptxGenJS.Slide, slideNum: number, subtitle: string) {
  slide.background = { color: 'F5F6F8' };
  // White container card matching dashboard shell
  slide.addShape('roundRect', {
    x: 0.35,
    y: 0.3,
    w: 9.3,
    h: 5.02,
    fill: { color: 'FFFFFF' },
    line: { color: 'EEEEEE', width: 1 },
    rectRadius: 0.14,
  });
  // Black brand pill top-left
  slide.addShape('roundRect', {
    x: 0.6,
    y: 0.48,
    w: 0.52,
    h: 0.36,
    fill: { color: '111111' },
    rectRadius: 0.08,
  });
  slide.addText('CS.', {
    x: 0.6,
    y: 0.49,
    w: 0.52,
    h: 0.34,
    fontFace: 'Inter',
    fontSize: 13,
    bold: true,
    color: 'FFFFFF',
    align: 'center',
  });
  slide.addText(subtitle, {
    x: 1.25,
    y: 0.52,
    w: 6.5,
    h: 0.28,
    fontFace: 'Inter',
    fontSize: 10,
    bold: true,
    color: '2563EB',
  });
  slide.addText(`CoreShift | Case Study No. 13   •   Slide ${slideNum} / 6`, {
    x: 6.2,
    y: 5.02,
    w: 3.2,
    h: 0.24,
    fontFace: 'Inter',
    fontSize: 8.5,
    color: '777777',
    align: 'right',
  });
}

async function main() {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_16x9';
  pptx.author = 'CoreShift SEPM Project';
  pptx.title = 'CoreShift — Migrating a 1.2M-Line COBOL Core Banking System';

  // SLIDE 1: Introduction & Problem Statement
  const s1 = pptx.addSlide();
  addSlideFrame(s1, 1, 'CASE STUDY NO. 13 • INTRODUCTION & PROBLEM STATEMENT');
  s1.addText('CoreShift: Migrating a 1.2M-Line\nCOBOL Core Banking System', {
    x: 0.65,
    y: 1.05,
    w: 8.6,
    h: 0.95,
    fontFace: 'Inter',
    fontSize: 26,
    bold: true,
    color: '111111',
  });
  s1.addText(
    'Cooperative bank core system (1989–2004 COBOL) facing retiring experts, instant-payment mandates, and strict zero-paisa reconciliation requirements.',
    {
      x: 0.65,
      y: 2.05,
      w: 8.4,
      h: 0.55,
      fontFace: 'Inter',
      fontSize: 12,
      color: '555555',
    }
  );
  const kpis1 = [
    { val: '1,200 KLOC', lbl: 'Legacy COBOL\n(1989–2004)' },
    { val: '900,000', lbl: 'Accounts across\n14 Product Types' },
    { val: '2 of 4', lbl: 'COBOL Experts\nRetiring Next Year' },
    { val: '0 Paise', lbl: 'Unexplained\nVariance Tolerance' },
  ];
  kpis1.forEach((k, idx) => {
    const x = 0.65 + idx * 2.18;
    s1.addShape('roundRect', {
      x,
      y: 2.95,
      w: 2.02,
      h: 1.45,
      fill: { color: 'F5F6F8' },
      line: { color: 'EEEEEE', width: 1 },
      rectRadius: 0.1,
    });
    s1.addText(k.val, {
      x: x + 0.15,
      y: 3.15,
      w: 1.72,
      h: 0.45,
      fontFace: 'Inter',
      fontSize: 18,
      bold: true,
      color: idx === 3 ? '2563EB' : '111111',
    });
    s1.addText(k.lbl, {
      x: x + 0.15,
      y: 3.68,
      w: 1.72,
      h: 0.55,
      fontFace: 'Inter',
      fontSize: 10.5,
      color: '555555',
    });
  });

  // SLIDE 2: Existing System, Proposed Architecture & Strangler-Fig
  const s2 = pptx.addSlide();
  addSlideFrame(s2, 2, 'REENGINEERING & STRANGLER-FIG ARCHITECTURE');
  s2.addText('Incremental Strangler-Fig Path (No Big-Bang Cutover)', {
    x: 0.65,
    y: 0.95,
    w: 8.5,
    h: 0.45,
    fontFace: 'Inter',
    fontSize: 20,
    bold: true,
    color: '111111',
  });
  const waves = [
    ['Wave 0', 'Reverse Engineering', 'Parse 1,200 KLOC COBOL & interview 4 SMEs before 2 retire.'],
    ['Wave 1', 'Strangler API Gateway', 'Route 100% traffic to COBOL; mirror inputs to Modern Core (220 KLOC).'],
    ['Wave 2', 'Shadow Parallel Run', 'Verify interest, penalties & EOD across 14 products at 0-paisa tolerance.'],
    ['Wave 3–4', '02:00 AM Cutover', 'Shift verified product slices with <5m rollback; retire COBOL modules.'],
  ];
  waves.forEach((w, idx) => {
    const y = 1.55 + idx * 0.82;
    s2.addShape('roundRect', {
      x: 0.65,
      y,
      w: 8.65,
      h: 0.68,
      fill: { color: 'F5F6F8' },
      rectRadius: 0.08,
    });
    s2.addText(w[0] ?? '', {
      x: 0.8,
      y: y + 0.17,
      w: 1.1,
      h: 0.34,
      fontFace: 'Inter',
      fontSize: 11,
      bold: true,
      color: '2563EB',
    });
    s2.addText(w[1] ?? '', {
      x: 1.95,
      y: y + 0.17,
      w: 2.2,
      h: 0.34,
      fontFace: 'Inter',
      fontSize: 11.5,
      bold: true,
      color: '111111',
    });
    s2.addText(w[2] ?? '', {
      x: 4.2,
      y: y + 0.14,
      w: 4.95,
      h: 0.4,
      fontFace: 'Inter',
      fontSize: 10.5,
      color: '555555',
    });
  });

  // SLIDE 3: Parallel-Run Testing & Reconciliation
  const s3 = pptx.addSlide();
  addSlideFrame(s3, 3, 'PARALLEL-RUN TESTING & RECONCILIATION');
  s3.addText('Dual-Engine Verification & Stratified Sampling', {
    x: 0.65,
    y: 0.95,
    w: 8.5,
    h: 0.45,
    fontFace: 'Inter',
    fontSize: 20,
    bold: true,
    color: '111111',
  });
  s3.addText(
    [
      { text: '• Exact Integer-Paisa Math: ', options: { bold: true } },
      { text: 'Both Legacy COBOL & Modern CoreShift engines use BigInt paise (zero IEEE-754 float drift).\n' },
      { text: '• Tolerance Policy: ', options: { bold: true } },
      { text: '0 paise unexplained variance. A 1-paisa midpoint difference is flagged unless explained by authorized Rule RBI-RND-01.\n' },
      { text: '• Stratified + Census Sampling: ', options: { bold: true } },
      { text: 'Proportionate + boundary sampling across Products 01–13 (899,970 accts) and 100% census of Product 14 (all 30 accounts).\n' },
      { text: '• Live Results: ', options: { bold: true } },
      { text: 'Baseline PR-BATCH-001 isolated 7 controlled legacy discrepancies across 96 fixtures; post-remediation achieved 0 mismatches.' },
    ],
    {
      x: 0.65,
      y: 1.55,
      w: 4.2,
      h: 3.2,
      fontFace: 'Inter',
      fontSize: 11,
      color: '333333',
      valign: 'top',
    }
  );
  const prShot = path.join(SHOTS_DIR, '03-parallel-run.png');
  if (fs.existsSync(prShot)) {
    s3.addImage({ path: prShot, x: 5.0, y: 1.55, w: 4.3, h: 2.69 });
  }

  // SLIDE 4: COCOMO Estimation, Quality Metrics & Risk Management
  const s4 = pptx.addSlide();
  addSlideFrame(s4, 4, 'COCOMO ESTIMATION, QA METRICS & RISK MANAGEMENT');
  s4.addText('Quantitative Planning & RMMM Governance', {
    x: 0.65,
    y: 0.95,
    w: 8.5,
    h: 0.45,
    fontFace: 'Inter',
    fontSize: 20,
    bold: true,
    color: '111111',
  });
  const boxes4 = [
    {
      title: 'Basic COCOMO (Semi-Detached)',
      body: '• Target 220 KLOC: 1,260.77 PM | 30.42 mo | 41.45 staff\n• Legacy 1,200 KLOC: 8,429.55 PM | 59.15 mo\n• 81.67% LOC drop ≠ 82% less work (rule archaeology & reconciliation cost)',
    },
    {
      title: 'Quality Assurance (220 KLOC Benchmark)',
      body: '• Pre-release: 310 / 220 = 1.409 defects/KLOC\n• Post-release: 48 / 220 = 0.218 defects/KLOC\n• DRE: 310 / 358 = 86.59% (Not acceptable without 0p gating)',
    },
    {
      title: 'Top RMMM Risks',
      body: '• RSK-01 (Score 25): 2 of 4 COBOL SMEs retiring -> Month 1–4 handover\n• RSK-02 (Score 20): Financial divergence -> 0p parallel gate\n• RSK-03 (Score 15): 02:00 AM cutover -> <5m gateway rollback',
    },
  ];
  boxes4.forEach((b, idx) => {
    const x = 0.65 + idx * 2.95;
    s4.addShape('roundRect', {
      x,
      y: 1.6,
      w: 2.8,
      h: 3.1,
      fill: { color: 'F5F6F8' },
      rectRadius: 0.1,
    });
    s4.addText(b.title, {
      x: x + 0.15,
      y: 1.75,
      w: 2.5,
      h: 0.45,
      fontFace: 'Inter',
      fontSize: 11.5,
      bold: true,
      color: '2563EB',
    });
    s4.addText(b.body, {
      x: x + 0.15,
      y: 2.3,
      w: 2.5,
      h: 2.25,
      fontFace: 'Inter',
      fontSize: 10,
      color: '333333',
      valign: 'top',
    });
  });

  // SLIDE 5: Actual Implementation Screenshots & Results
  const s5 = pptx.addSlide();
  addSlideFrame(s5, 5, 'LIVE IMPLEMENTATION SCREENSHOTS & TEST VERIFICATION');
  s5.addText('Working Full-Stack Workbench & 7/7 Passing Vitest Suite', {
    x: 0.65,
    y: 0.92,
    w: 8.5,
    h: 0.42,
    fontFace: 'Inter',
    fontSize: 19,
    bold: true,
    color: '111111',
  });
  const ovShot = path.join(SHOTS_DIR, '02-overview.png');
  const archShot = path.join(SHOTS_DIR, '06-architecture.png');
  if (fs.existsSync(ovShot)) {
    s5.addImage({ path: ovShot, x: 0.65, y: 1.48, w: 4.35, h: 2.72 });
  }
  if (fs.existsSync(archShot)) {
    s5.addImage({ path: archShot, x: 5.15, y: 1.48, w: 4.15, h: 2.6 });
  }
  s5.addText('Left: Overview Dashboard matching exact reference design  |  Right: Live Mermaid Strangler-Fig Architecture', {
    x: 0.65,
    y: 4.38,
    w: 8.65,
    h: 0.35,
    fontFace: 'Inter',
    fontSize: 10,
    color: '555555',
    align: 'center',
  });

  // SLIDE 6: Conclusion & Future Scope
  const s6 = pptx.addSlide();
  addSlideFrame(s6, 6, 'CONCLUSION & FUTURE SCOPE');
  s6.addText('Conclusion & Semester III SEPM Alignment', {
    x: 0.65,
    y: 0.95,
    w: 8.5,
    h: 0.45,
    fontFace: 'Inter',
    fontSize: 20,
    bold: true,
    color: '111111',
  });
  s6.addText(
    [
      { text: 'Key Outcomes Achieved:\n', options: { bold: true, color: '2563EB' } },
      { text: '• Replaced risky big-bang cutover with Strangler-Fig product-slice migration.\n' },
      { text: '• Proved 0-paisa reconciliation parity using independent BigInt engines & Product 14 census.\n' },
      { text: '• Captured retiring SME knowledge & verified all 5 Semester III SEPM syllabus modules.\n\n' },
      { text: 'Future Scope:\n', options: { bold: true, color: '2563EB' } },
      { text: '• Automated COBOL copybook AST parser for rule extraction.\n' },
      { text: '• Peak UPI/IMPS throughput stress-testing harness & multi-currency GL replay.' },
    ],
    {
      x: 0.65,
      y: 1.6,
      w: 8.6,
      h: 3.1,
      fontFace: 'Inter',
      fontSize: 12.5,
      color: '222222',
      valign: 'top',
    }
  );

  await pptx.writeFile({ fileName: OUT_PPTX });
  console.log('Generated PPTX:', OUT_PPTX);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
