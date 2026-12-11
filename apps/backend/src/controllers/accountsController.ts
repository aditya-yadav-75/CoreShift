import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { formatPaiseINR } from '../engines/money.js';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { HttpError } from '../middleware/errorHandler.js';
import { CASE_STUDY_FACTS } from '../services/cocomoService.js';
import { emitNotificationIfEnabled } from '../services/notificationService.js';
import { prisma, serializePaise } from '../utils/prisma.js';

const paiseInputSchema = z
  .union([
    z.string().trim().regex(/^-?\d+$/, 'Principal paise must be an integer string.'),
    z.number().int(),
  ])
  .transform((val) => BigInt(val));

const createAccountSchema = z.object({
  productId: z.number().int().positive(),
  accountNumber: z
    .string()
    .trim()
    .min(6)
    .max(24)
    .regex(/^[A-Z0-9-]+$/, 'Account number must use uppercase letters, digits, or hyphens.'),
  holderLabel: z.string().trim().min(3).max(80),
  principalPaise: paiseInputSchema.refine(
    (v) => v >= -100_000_000_000n && v <= 10_000_000_000_000n,
    'Principal out of supported bounds.'
  ),
  accrualDays: z.number().int().min(1).max(366).default(30),
  status: z.enum(['ACTIVE', 'DORMANT', 'OVERDRAWN', 'FROZEN', 'CLOSED']).default('ACTIVE'),
  isBoundaryCase: z.boolean().default(false),
  boundaryNote: z.string().max(240).optional(),
  hasLegacyQuirk: z.boolean().default(false),
  legacyQuirkCode: z.string().max(60).nullable().optional(),
});

const updateDistributionsSchema = z
  .object({
    distributions: z
      .array(
        z.object({
          id: z.number().int().positive(),
          aggregateAccountCount: z.number().int().min(1),
        })
      )
      .length(14, 'All 14 product types must be included.'),
  })
  .refine(
    (data) => new Set(data.distributions.map((d) => d.id)).size === 14,
    {
      message: 'Duplicate product IDs are not permitted; all 14 unique products must be provided.',
      path: ['distributions'],
    }
  );

export async function listProducts(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const products = await prisma.bankingProduct.findMany({
      include: {
        _count: {
          select: { accounts: true },
        },
        accounts: {
          select: {
            isBoundaryCase: true,
            hasLegacyQuirk: true,
            principalPaise: true,
          },
        },
      },
      orderBy: { id: 'asc' },
    });

    const totalAggregateAccounts = products.reduce(
      (sum, p) => sum + p.aggregateAccountCount,
      0
    );

    res.json({
      caseStudyTotalAccounts: CASE_STUDY_FACTS.totalAccounts,
      totalAggregateAccounts,
      product14InvariantMet:
        products.find((p) => p.code === 'PROD-14')?.aggregateAccountCount === 30,
      products: products.map((p) => ({
        id: p.id,
        code: p.code,
        name: p.name,
        category: p.category,
        aggregateAccountCount: p.aggregateAccountCount,
        syntheticSampleCount: p._count.accounts,
        boundaryCount: p.accounts.filter((a) => a.isBoundaryCase).length,
        quirkCount: p.accounts.filter((a) => a.hasLegacyQuirk).length,
        annualRateBps: p.annualRateBps,
        annualRatePercent: (p.annualRateBps / 100).toFixed(2),
        minBalancePaise: serializePaise(p.minBalancePaise),
        minBalanceFormatted: formatPaiseINR(p.minBalancePaise),
        penaltyAmountPaise: serializePaise(p.penaltyAmountPaise),
        penaltyAmountFormatted: formatPaiseINR(p.penaltyAmountPaise),
        penaltyRuleCode: p.penaltyRuleCode,
        roundingPolicy: p.roundingPolicy,
        isLegacyQuirkProduct: p.isLegacyQuirkProduct,
        description: p.description,
      })),
    });
  } catch (err) {
    next(err);
  }
}

export async function updateProductDistributions(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = updateDistributionsSchema.parse(req.body);
    const total = parsed.distributions.reduce(
      (sum, d) => sum + d.aggregateAccountCount,
      0
    );
    if (total !== CASE_STUDY_FACTS.totalAccounts) {
      res.status(400).json({
        error: `Aggregate account counts across the 14 products must equal exactly ${CASE_STUDY_FACTS.totalAccounts.toLocaleString()} (got ${total.toLocaleString()}).`,
      });
      return;
    }

    await prisma.$transaction(async (tx) => {
      const dbProducts = await tx.bankingProduct.findMany({
        select: { id: true, code: true },
      });
      if (dbProducts.length !== CASE_STUDY_FACTS.productTypeCount) {
        throw new HttpError(409, 'Database does not contain all 14 banking product types.');
      }

      const dbIdSet = new Set(dbProducts.map((p) => p.id));
      for (const item of parsed.distributions) {
        if (!dbIdSet.has(item.id)) {
          throw new HttpError(400, `Unknown banking product ID: ${item.id}.`);
        }
      }

      const p14 = dbProducts.find((p) => p.code === 'PROD-14');
      const p14Entry = parsed.distributions.find((d) => d.id === p14?.id);
      if (!p14Entry || p14Entry.aggregateAccountCount !== CASE_STUDY_FACTS.product14AccountCount) {
        throw new HttpError(
          400,
          'Case Study invariant: Product 14 must maintain exactly 30 accounts.'
        );
      }

      for (const item of parsed.distributions) {
        await tx.bankingProduct.update({
          where: { id: item.id },
          data: { aggregateAccountCount: item.aggregateAccountCount },
        });
      }
    });

    res.json({
      message: 'Product distributions updated while preserving 900,000 total and P14=30.',
    });
  } catch (err) {
    next(err);
  }
}

export async function listAccounts(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const productCode = req.query.productCode ? String(req.query.productCode) : undefined;
    const status = req.query.status ? String(req.query.status) : undefined;
    const boundaryOnly = req.query.boundaryOnly === 'true';
    const search = req.query.q ? String(req.query.q).trim() : undefined;

    const accounts = await prisma.syntheticAccount.findMany({
      where: {
        ...(productCode ? { product: { code: productCode } } : {}),
        ...(status ? { status } : {}),
        ...(boundaryOnly ? { isBoundaryCase: true } : {}),
        ...(search
          ? {
              OR: [
                { accountNumber: { contains: search } },
                { holderLabel: { contains: search } },
              ],
            }
          : {}),
      },
      include: { product: true },
      orderBy: [{ productId: 'asc' }, { id: 'asc' }],
    });

    res.json({
      isSyntheticDataset: true,
      count: accounts.length,
      accounts: accounts.map((a) => ({
        id: a.id,
        accountNumber: a.accountNumber,
        productId: a.productId,
        productCode: a.product.code,
        productName: a.product.name,
        annualRateBps: a.product.annualRateBps,
        holderLabel: a.holderLabel,
        principalPaise: serializePaise(a.principalPaise),
        principalFormatted: formatPaiseINR(a.principalPaise),
        accrualDays: a.accrualDays,
        status: a.status,
        isBoundaryCase: a.isBoundaryCase,
        boundaryNote: a.boundaryNote,
        hasLegacyQuirk: a.hasLegacyQuirk,
        legacyQuirkCode: a.legacyQuirkCode,
        lastInterestDate: a.lastInterestDate,
      })),
    });
  } catch (err) {
    next(err);
  }
}

export async function createSyntheticAccount(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = createAccountSchema.parse(req.body);
    const product = await prisma.bankingProduct.findUnique({
      where: { id: parsed.productId },
    });
    if (!product) {
      res.status(404).json({ error: 'Selected banking product does not exist.' });
      return;
    }

    const existing = await prisma.syntheticAccount.findUnique({
      where: { accountNumber: parsed.accountNumber },
    });
    if (existing) {
      res.status(409).json({ error: 'Account number already exists in synthetic fixtures.' });
      return;
    }

    const created = await prisma.syntheticAccount.create({
      data: {
        productId: parsed.productId,
        accountNumber: parsed.accountNumber,
        holderLabel: parsed.holderLabel.startsWith('SYNTH')
          ? parsed.holderLabel
          : `SYNTH-${parsed.holderLabel}`,
        principalPaise: parsed.principalPaise,
        accrualDays: parsed.accrualDays,
        status: parsed.status,
        isBoundaryCase: parsed.isBoundaryCase,
        boundaryNote: parsed.boundaryNote ?? null,
        hasLegacyQuirk: parsed.hasLegacyQuirk,
        legacyQuirkCode: parsed.legacyQuirkCode ?? null,
        lastInterestDate: new Date().toISOString().slice(0, 10),
      },
      include: { product: true },
    });

    if (req.user) {
      await emitNotificationIfEnabled(req.user.userId, 'PRODUCT_STATUS', {
        title: `Synthetic Fixture Added (${created.product.code})`,
        message: `Account ${created.accountNumber} added to ${created.product.name}.`,
        severity: 'info',
        targetRoute: '/accounts',
      });
    }

    res.status(201).json({
      account: {
        id: created.id,
        accountNumber: created.accountNumber,
        productCode: created.product.code,
        holderLabel: created.holderLabel,
        principalPaise: serializePaise(created.principalPaise),
        principalFormatted: formatPaiseINR(created.principalPaise),
        status: created.status,
      },
    });
  } catch (err) {
    next(err);
  }
}
