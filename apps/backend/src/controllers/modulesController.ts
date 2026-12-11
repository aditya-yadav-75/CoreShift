import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import {
  CASE_STUDY_FACTS,
  calculateSemiDetachedCocomo,
  getCaseStudyQualityMetrics,
} from '../services/cocomoService.js';
import {
  getDocumentBySlug,
  listDiagrams,
  listDocuments,
} from '../services/docService.js';
import { emitNotificationIfEnabled } from '../services/notificationService.js';
import { prisma } from '../utils/prisma.js';

const cocomoQuerySchema = z.object({
  customKloc: z.number().positive().max(10000).optional(),
});

const riskStatusSchema = z.object({
  status: z.enum(['OPEN', 'MITIGATING', 'MONITORING', 'CONTROLLED']),
  probability: z.number().int().min(1).max(5).optional(),
  impact: z.number().int().min(1).max(5).optional(),
});

const createRiskSchema = z.object({
  title: z.string().trim().min(4).max(120),
  category: z.enum([
    'KNOWLEDGE_LOSS',
    'FINANCIAL_DIVERGENCE',
    'CUTOVER',
    'DATA_MIGRATION',
    'SECURITY',
    'INTEGRATION',
  ]),
  probability: z.number().int().min(1).max(5),
  impact: z.number().int().min(1).max(5),
  owner: z.string().trim().min(2).max(60),
  mitigationPlan: z.string().trim().min(5).max(400),
  monitoringMetric: z.string().trim().min(5).max(200),
  contingencyPlan: z.string().trim().min(5).max(400),
});

const ktStatusSchema = z.object({
  status: z.enum(['COMPLETED', 'IN_PROGRESS', 'URGENT']),
});

function scoreToPriority(score: number): string {
  if (score >= 16) return 'CRITICAL';
  if (score >= 10) return 'HIGH';
  if (score >= 5) return 'MEDIUM';
  return 'LOW';
}

export function getEstimation(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  try {
    const rawCustom = req.query.customKloc ? Number(req.query.customKloc) : undefined;
    const parsed = cocomoQuerySchema.parse({ customKloc: rawCustom });

    const legacyBaseline = calculateSemiDetachedCocomo(CASE_STUDY_FACTS.legacyKloc);
    const modernTarget = calculateSemiDetachedCocomo(CASE_STUDY_FACTS.modernKloc);
    const customSimulation = parsed.customKloc
      ? calculateSemiDetachedCocomo(parsed.customKloc)
      : null;

    const quality = getCaseStudyQualityMetrics();

    res.json({
      disclaimer:
        'Theoretical Basic COCOMO (Semi-Detached) estimate for academic & executive planning — NOT an approved staffing commitment.',
      facts: {
        legacyKloc: CASE_STUDY_FACTS.legacyKloc,
        modernKloc: CASE_STUDY_FACTS.modernKloc,
        locReductionPercent: quality.derived.locReductionPercent,
      },
      legacyBaseline,
      modernTarget,
      customSimulation,
      locRatioFallacyReasons: [
        'COBOL verbosity (verbose DATA DIVISION and procedural boilerplate) inflates legacy KLOC; translating into concise modern TypeScript/services reduces syntax volume by 81.67% without eliminating any domain complexity.',
        'Requirements archaeology across 1989–2004 undocumented modules and interviewing 4 remaining SMEs (2 retiring next year) consumes substantial effort independent of target line count.',
        'Building the Strangler-Fig routing layer, dual-write/shadow parallel-run comparator, and reconciling 900,000 accounts to 0-paisa tolerance adds significant testing & integration effort.',
        'Regulatory instant-payment throughput, audit trails, data cleansing, and 02:00 AM cutover/rollback rehearsal represent fixed engineering effort regardless of LOC shrinkage.',
      ],
    });
  } catch (err) {
    next(err);
  }
}

export async function listRisks(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const [risks, knowledgeTasks] = await Promise.all([
      prisma.riskItem.findMany({ orderBy: [{ riskScore: 'desc' }, { id: 'asc' }] }),
      prisma.knowledgeCaptureTask.findMany({ orderBy: { id: 'asc' } }),
    ]);

    res.json({ risks, knowledgeTasks });
  } catch (err) {
    next(err);
  }
}

export async function createRisk(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = createRiskSchema.parse(req.body);
    const count = await prisma.riskItem.count();
    const score = parsed.probability * parsed.impact;
    const priority = scoreToPriority(score);
    const risk = await prisma.riskItem.create({
      data: {
        code: `RSK-${String(count + 1).padStart(2, '0')}`,
        title: parsed.title,
        category: parsed.category,
        probability: parsed.probability,
        impact: parsed.impact,
        riskScore: score,
        priority,
        owner: parsed.owner,
        status: 'OPEN',
        mitigationPlan: parsed.mitigationPlan,
        monitoringMetric: parsed.monitoringMetric,
        contingencyPlan: parsed.contingencyPlan,
      },
    });

    if (req.user && priority === 'CRITICAL') {
      await emitNotificationIfEnabled(req.user.userId, 'CRITICAL_RISK', {
        title: `Critical Risk Logged: ${risk.code}`,
        message: `${risk.title} (Score ${risk.riskScore}) requires immediate RMMM attention.`,
        severity: 'critical',
        targetRoute: '/risk-management',
      });
    }

    res.status(201).json({ risk });
  } catch (err) {
    next(err);
  }
}

export async function updateRisk(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid risk ID.' });
      return;
    }
    const existing = await prisma.riskItem.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ error: 'Risk item not found.' });
      return;
    }
    const parsed = riskStatusSchema.parse(req.body);
    const p = parsed.probability ?? existing.probability;
    const i = parsed.impact ?? existing.impact;
    const score = p * i;

    const updated = await prisma.riskItem.update({
      where: { id },
      data: {
        status: parsed.status,
        probability: p,
        impact: i,
        riskScore: score,
        priority: scoreToPriority(score),
      },
    });

    res.json({ risk: updated });
  } catch (err) {
    next(err);
  }
}

export async function updateKnowledgeTask(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid task ID.' });
      return;
    }
    const parsed = ktStatusSchema.parse(req.body);
    const updated = await prisma.knowledgeCaptureTask.update({
      where: { id },
      data: { status: parsed.status },
    });
    res.json({ task: updated });
  } catch (err) {
    next(err);
  }
}

export function getArchitecture(
  _req: Request,
  res: Response
): void {
  res.json({
    strategy: 'STRANGLER_FIG_INCREMENTAL',
    diagrams: listDiagrams(),
  });
}

export function getDocumentationList(
  _req: Request,
  res: Response
): void {
  res.json({
    documents: listDocuments(),
  });
}

export function getDocumentationDetail(
  req: Request,
  res: Response
): void {
  const doc = getDocumentBySlug(String(req.params.slug));
  if (!doc) {
    res.status(404).json({ error: 'Document not found.' });
    return;
  }
  res.json({ document: doc });
}
