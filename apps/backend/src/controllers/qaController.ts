import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { getCaseStudyQualityMetrics } from '../services/cocomoService.js';
import { emitNotificationIfEnabled } from '../services/notificationService.js';
import { prisma } from '../utils/prisma.js';

const createDefectSchema = z.object({
  title: z.string().trim().min(4).max(120),
  severity: z.enum(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']),
  phase: z.enum(['PRE_RELEASE', 'POST_RELEASE']),
  moduleName: z.string().trim().min(2).max(60),
  description: z.string().trim().min(5).max(400),
});

const updateDefectSchema = z.object({
  status: z.enum(['OPEN', 'IN_REVIEW', 'RESOLVED', 'VERIFIED']),
  resolutionNote: z.string().trim().max(300).optional(),
});

const updateTestSchema = z.object({
  status: z.enum(['PASSED', 'FAILED', 'PENDING']),
});

export async function getQaDashboard(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const [testCases, defects] = await Promise.all([
      prisma.qaTestCase.findMany({ orderBy: { id: 'asc' } }),
      prisma.qaDefect.findMany({ orderBy: { id: 'desc' } }),
    ]);

    const quality = getCaseStudyQualityMetrics();

    const byLevel = ['UNIT', 'INTEGRATION', 'SYSTEM', 'ACCEPTANCE'].map((lvl) => {
      const subset = testCases.filter((t) => t.testLevel === lvl);
      return {
        level: lvl,
        total: subset.length,
        passed: subset.filter((t) => t.status === 'PASSED').length,
        failed: subset.filter((t) => t.status === 'FAILED').length,
      };
    });

    const byTechnique = ['WHITE_BOX', 'BLACK_BOX', 'REGRESSION'].map((tech) => {
      const subset = testCases.filter((t) => t.technique === tech);
      return {
        technique: tech,
        total: subset.length,
        passed: subset.filter((t) => t.status === 'PASSED').length,
        failed: subset.filter((t) => t.status === 'FAILED').length,
      };
    });

    res.json({
      caseStudyMetrics: quality,
      summary: {
        totalTestCases: testCases.length,
        passedTests: testCases.filter((t) => t.status === 'PASSED').length,
        failedTests: testCases.filter((t) => t.status === 'FAILED').length,
        openDefects: defects.filter((d) => d.status === 'OPEN' || d.status === 'IN_REVIEW').length,
      },
      byLevel,
      byTechnique,
      testCases,
      defects,
    });
  } catch (err) {
    next(err);
  }
}

export async function createDefect(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = createDefectSchema.parse(req.body);
    const count = await prisma.qaDefect.count();
    const code = `DEF-${String(count + 101).padStart(3, '0')}`;

    const created = await prisma.qaDefect.create({
      data: {
        code,
        title: parsed.title,
        severity: parsed.severity,
        phase: parsed.phase,
        status: 'OPEN',
        moduleName: parsed.moduleName,
        description: parsed.description,
        resolutionNote: 'Logged during QA inspection.',
      },
    });

    res.status(201).json({ defect: created });
  } catch (err) {
    next(err);
  }
}

export async function updateDefect(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid defect ID.' });
      return;
    }
    const parsed = updateDefectSchema.parse(req.body);
    const updated = await prisma.qaDefect.update({
      where: { id },
      data: {
        status: parsed.status,
        ...(parsed.resolutionNote ? { resolutionNote: parsed.resolutionNote } : {}),
      },
    });
    res.json({ defect: updated });
  } catch (err) {
    next(err);
  }
}

export async function updateTestCase(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid test case ID.' });
      return;
    }
    const parsed = updateTestSchema.parse(req.body);
    const updated = await prisma.qaTestCase.update({
      where: { id },
      data: { status: parsed.status, lastRunAt: new Date() },
    });

    if (req.user && updated.status === 'FAILED') {
      await emitNotificationIfEnabled(req.user.userId, 'FAILED_REGRESSION', {
        title: `Regression Test Failed: ${updated.code}`,
        message: `${updated.title} (${updated.moduleName}) transitioned to FAILED.`,
        severity: 'warning',
        targetRoute: '/qa',
      });
    }

    res.json({ testCase: updated });
  } catch (err) {
    next(err);
  }
}
