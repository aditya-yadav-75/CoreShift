import bcrypt from 'bcrypt';
import express from 'express';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../apps/backend/src/app.js';
import { errorHandler } from '../apps/backend/src/middleware/errorHandler.js';
import { resetLoginRateLimiter } from '../apps/backend/src/middleware/rateLimitMiddleware.js';
import { executeParallelRunBatch } from '../apps/backend/src/services/reconciliationService.js';
import { env, normalizeOrigin, parseAllowedOrigins } from '../apps/backend/src/utils/env.js';
import { prisma } from '../apps/backend/src/utils/prisma.js';

const app = createApp();

describe('Security, RBAC, Rate Limiting, CSRF & Database Integrity', () => {
  const auditorEmail = 'auditor-test@coreshift.edu';
  const qaLeadEmail = 'qalead-test@coreshift.edu';
  const testAcctNo = 'SYN-RBAC-991';

  beforeEach(() => {
    resetLoginRateLimiter();
  });

  afterAll(async () => {
    await prisma.syntheticAccount.deleteMany({ where: { accountNumber: testAcctNo } });
    await prisma.user.deleteMany({
      where: { email: { in: [auditorEmail, qaLeadEmail] } },
    });
    resetLoginRateLimiter();
  });

  it('enforces role-based access control across AUDITOR, QA_LEAD, and MIGRATION_ARCHITECT', async () => {
    const pwHash = await bcrypt.hash('RolePass@2026', 10);
    await prisma.user.upsert({
      where: { email: auditorEmail },
      update: { role: 'AUDITOR', passwordHash: pwHash },
      create: { email: auditorEmail, name: 'Audit User', role: 'AUDITOR', passwordHash: pwHash },
    });
    await prisma.user.upsert({
      where: { email: qaLeadEmail },
      update: { role: 'QA_LEAD', passwordHash: pwHash },
      create: { email: qaLeadEmail, name: 'QA Lead User', role: 'QA_LEAD', passwordHash: pwHash },
    });

    // 1. AUDITOR: read allowed, mutations return 403
    const auditorAgent = request.agent(app);
    const aLogin = await auditorAgent
      .post('/api/auth/login')
      .send({ email: auditorEmail, password: 'RolePass@2026' });
    expect(aLogin.status).toBe(200);
    const aCsrf = aLogin.body.csrfToken as string;

    expect((await auditorAgent.get('/api/accounts/products')).status).toBe(200);
    expect((await auditorAgent.get('/api/qa')).status).toBe(200);
    expect((await auditorAgent.get('/api/risks')).status).toBe(200);

    expect(
      (
        await auditorAgent
          .post('/api/parallel-run/execute')
          .set('X-CSRF-Token', aCsrf)
          .send({ simulateQuirks: false, allowAuthorizedRounding: true })
      ).status
    ).toBe(403);
    expect(
      (
        await auditorAgent
          .post('/api/qa/defects')
          .set('X-CSRF-Token', aCsrf)
          .send({
            title: 'Should Fail',
            severity: 'LOW',
            phase: 'PRE_RELEASE',
            moduleName: 'QA',
            description: 'Auditor cannot log defects.',
          })
      ).status
    ).toBe(403);
    expect(
      (
        await auditorAgent
          .post('/api/risks')
          .set('X-CSRF-Token', aCsrf)
          .send({
            title: 'Should Fail',
            category: 'SECURITY',
            probability: 1,
            impact: 1,
            owner: 'Audit',
            mitigationPlan: 'None needed',
            monitoringMetric: 'None needed',
            contingencyPlan: 'None needed',
          })
      ).status
    ).toBe(403);

    // 2. QA_LEAD: parallel-run + QA allowed, accounts/risk mutations return 403
    const qaAgent = request.agent(app);
    const qLogin = await qaAgent
      .post('/api/auth/login')
      .send({ email: qaLeadEmail, password: 'RolePass@2026' });
    expect(qLogin.status).toBe(200);
    const qCsrf = qLogin.body.csrfToken as string;

    expect(
      (
        await qaAgent
          .post('/api/parallel-run/simulate-single')
          .set('X-CSRF-Token', qCsrf)
          .send({
            principalPaise: '100000',
            annualRateBps: 400,
            accrualDays: 30,
            minBalancePaise: '0',
            penaltyAmountPaise: '0',
            accountStatus: 'ACTIVE',
            roundingPolicy: 'HALF_EVEN',
          })
      ).status
    ).toBe(200);

    expect(
      (
        await qaAgent
          .post('/api/accounts')
          .set('X-CSRF-Token', qCsrf)
          .send({
            productId: 1,
            accountNumber: testAcctNo,
            holderLabel: 'SYNTH-QA-FAIL',
            principalPaise: '100000',
          })
      ).status
    ).toBe(403);
  });

  it('rate-limits brute-force login attempts with 429 and validates CSRF Origin/Referer', async () => {
    for (let i = 0; i < 8; i += 1) {
      const r = await request(app).post('/api/auth/login').send({
        email: env.demoAdminEmail,
        password: 'WrongPassword999',
      });
      expect(r.status).toBe(401);
    }

    const throttled = await request(app).post('/api/auth/login').send({
      email: env.demoAdminEmail,
      password: 'WrongPassword999',
    });
    expect(throttled.status).toBe(429);
    expect(throttled.headers['retry-after']).toBeTruthy();

    resetLoginRateLimiter();

    // Valid login + CSRF Origin/Referer checks
    const agent = request.agent(app);
    const okLogin = await agent.post('/api/auth/login').send({
      email: env.demoAdminEmail,
      password: env.demoAdminPassword,
    });
    expect(okLogin.status).toBe(200);
    const csrf = okLogin.body.csrfToken as string;

    const badOrigin = await agent
      .patch('/api/settings/preferences')
      .set('Origin', 'https://evil.example.com')
      .set('X-CSRF-Token', csrf)
      .send({ theme: 'dark' });
    expect(badOrigin.status).toBe(403);

    const badReferer = await agent
      .patch('/api/settings/preferences')
      .set('Referer', 'https://evil.example.com/attack')
      .set('X-CSRF-Token', csrf)
      .send({ theme: 'dark' });
    expect(badReferer.status).toBe(403);
  });

  it('rejects duplicate product IDs without partial updates and generates collision-free concurrent batch codes', async () => {
    const agent = request.agent(app);
    const loginRes = await agent.post('/api/auth/login').send({
      email: env.demoAdminEmail,
      password: env.demoAdminPassword,
    });
    const csrf = loginRes.body.csrfToken as string;

    const prodRes = await agent.get('/api/accounts/products');
    const products = prodRes.body.products as Array<{ id: number; code: string; aggregateAccountCount: number }>;
    const p14 = products.find((p) => p.code === 'PROD-14')!;
    const p1 = products.find((p) => p.code === 'PROD-01')!;

    // Duplicate IDs summing to 900,000 with P14=30 must still be rejected (400)
    const duplicatePayload = [
      { id: p14.id, aggregateAccountCount: 30 },
      ...Array.from({ length: 12 }, () => ({ id: p1.id, aggregateAccountCount: 70000 })),
      { id: p1.id, aggregateAccountCount: 59970 },
    ];
    const dupRes = await agent
      .put('/api/accounts/products/distributions')
      .set('X-CSRF-Token', csrf)
      .send({ distributions: duplicatePayload });
    expect(dupRes.status).toBe(400);

    // Concurrent batch executions produce unique PR-BATCH-* codes
    const [b1, b2] = await Promise.all([
      executeParallelRunBatch({
        batchName: 'Concurrent Batch A',
        productCode: 'PROD-14',
        simulateQuirks: false,
        allowAuthorizedRounding: true,
        triggeredBy: env.demoAdminEmail,
      }),
      executeParallelRunBatch({
        batchName: 'Concurrent Batch B',
        productCode: 'PROD-14',
        simulateQuirks: false,
        allowAuthorizedRounding: true,
        triggeredBy: env.demoAdminEmail,
      }),
    ]);

    expect(b1?.batchCode).toBeTruthy();
    expect(b2?.batchCode).toBeTruthy();
    expect(b1?.batchCode).not.toBe(b2?.batchCode);
  });

  it('errorHandler never leaks internal exception details on unexpected 500 errors', async () => {
    const testApp = express();
    testApp.get('/boom', () => {
      throw new Error('SQLITE_CANTOPEN: internal path /var/secrets/coreshift.db');
    });
    testApp.use(errorHandler);

    const res = await request(testApp).get('/boom');
    expect(res.status).toBe(500);
    expect(res.body.error).toBe('An unexpected server error occurred.');
    expect(JSON.stringify(res.body)).not.toContain('SQLITE_CANTOPEN');
  });

  it('exposes /api/health and /api/health/ready and normalizes CORS/CSRF origins', async () => {
    const liveness = await request(app).get('/api/health');
    expect(liveness.status).toBe(200);
    expect(liveness.body.status).toBe('ok');
    expect(liveness.body.service).toBe('coreshift-backend');

    const readiness = await request(app).get('/api/health/ready');
    expect(readiness.status).toBe(200);
    expect(readiness.body.status).toBe('ready');
    expect(readiness.body.database).toBe('connected');

    expect(normalizeOrigin('https://coreshift-web.onrender.com/')).toBe(
      'https://coreshift-web.onrender.com'
    );
    expect(
      parseAllowedOrigins(
        'https://coreshift-web.onrender.com/, https://custom.coreshift.edu/'
      )
    ).toEqual(['https://coreshift-web.onrender.com', 'https://custom.coreshift.edu']);
  });
});
