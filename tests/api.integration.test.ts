import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../apps/backend/src/app.js';
import { env } from '../apps/backend/src/utils/env.js';

const app = createApp();

describe('CoreShift API Authentication, Case Study & Parallel-Run Integration', () => {
  it('blocks unauthenticated access to protected routes', async () => {
    const res = await request(app).get('/api/dashboard/overview');
    expect(res.status).toBe(401);

    const prRes = await request(app).get('/api/parallel-run/batches');
    expect(prRes.status).toBe(401);
  });

  it('rejects invalid credentials and supports login -> protected access -> CSRF -> logout', async () => {
    const badLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: env.demoAdminEmail, password: 'WrongPassword123' });
    expect(badLogin.status).toBe(401);

    const agent = request.agent(app);
    const loginRes = await agent
      .post('/api/auth/login')
      .send({
        email: env.demoAdminEmail,
        password: env.demoAdminPassword,
        rememberMe: false,
      });

    expect(loginRes.status).toBe(200);
    expect(loginRes.body.user.email).toBe(env.demoAdminEmail.toLowerCase());
    const csrfToken = loginRes.body.csrfToken as string;
    expect(csrfToken).toBeTruthy();

    // Verify protected GET works with HTTP-only session cookie
    const meRes = await agent.get('/api/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.name).toBe(env.demoAdminName);

    // Verify mutating POST without CSRF header is blocked (403)
    const noCsrfRes = await agent
      .post('/api/parallel-run/execute')
      .send({ simulateQuirks: false, allowAuthorizedRounding: true });
    expect(noCsrfRes.status).toBe(403);

    // Verify mutating POST with CSRF header succeeds and computes exact parallel run
    const runRes = await agent
      .post('/api/parallel-run/execute')
      .set('X-CSRF-Token', csrfToken)
      .send({
        batchName: 'Vitest Parity Verification Batch',
        simulateQuirks: false,
        allowAuthorizedRounding: true,
      });
    expect(runRes.status).toBe(201);
    expect(runRes.body.batch.mismatchCount).toBe(0);
    expect(runRes.body.batch.totalChecked).toBeGreaterThanOrEqual(90);

    // Verify Case Study invariants on /api/accounts/products
    const prodRes = await agent.get('/api/accounts/products');
    expect(prodRes.status).toBe(200);
    expect(prodRes.body.products).toHaveLength(14);
    expect(prodRes.body.totalAggregateAccounts).toBe(900000);
    expect(prodRes.body.product14InvariantMet).toBe(true);

    // Verify Case Study QA & COCOMO derived metrics
    const qaRes = await agent.get('/api/qa');
    expect(qaRes.status).toBe(200);
    expect(qaRes.body.caseStudyMetrics.derived.preReleaseDefectDensity).toBe(1.409);
    expect(qaRes.body.caseStudyMetrics.derived.postReleaseDefectDensity).toBe(0.218);
    expect(qaRes.body.caseStudyMetrics.derived.defectRemovalEfficiencyPercent).toBe(86.59);

    const cocomoRes = await agent.get('/api/estimation/cocomo');
    expect(cocomoRes.status).toBe(200);
    expect(cocomoRes.body.facts.locReductionPercent).toBe(81.67);
    expect(cocomoRes.body.modernTarget.kloc).toBe(220);

    // Verify Settings profile endpoint returns authenticated user profile & security metadata
    const settingsRes = await agent.get('/api/settings/profile');
    expect(settingsRes.status).toBe(200);
    expect(settingsRes.body.profile.email).toBe(env.demoAdminEmail.toLowerCase());
    expect(settingsRes.body.sessionSecurity.passwordHashing).toContain('bcrypt');

    // Logout clears session cookie
    const logoutRes = await agent
      .post('/api/auth/logout')
      .set('X-CSRF-Token', csrfToken);
    expect(logoutRes.status).toBe(200);

    const afterLogout = await agent.get('/api/auth/me');
    expect(afterLogout.status).toBe(401);
  });
});
