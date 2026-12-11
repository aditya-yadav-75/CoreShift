import bcrypt from 'bcrypt';
import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { createApp } from '../apps/backend/src/app.js';
import { env } from '../apps/backend/src/utils/env.js';
import { prisma } from '../apps/backend/src/utils/prisma.js';

const app = createApp();

// 1x1 transparent PNG (67 bytes)
const VALID_PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

describe('Settings, Profile, Security, Notifications & Ownership Integration', () => {
  const secondaryEmail = 'peer-reviewer@coreshift.edu';

  afterAll(async () => {
    // Restore demo admin defaults & clean temporary test user
    const defaultHash = await bcrypt.hash(env.demoAdminPassword, 10);
    const admin = await prisma.user.findUnique({
      where: { email: env.demoAdminEmail.toLowerCase() },
    });
    if (admin) {
      await prisma.user.update({
        where: { id: admin.id },
        data: {
          name: env.demoAdminName,
          passwordHash: defaultHash,
          avatarDataUrl: null,
        },
      });
      await prisma.userSettings.upsert({
        where: { userId: admin.id },
        update: {
          theme: 'system',
          dateFormat: 'DD/MM/YYYY',
          numberFormat: 'en-IN',
          defaultLandingPage: '/',
          defaultChartRange: 'weekly',
          tableRowsPerPage: 15,
          confirmDestructiveActions: true,
          notifyProductStatus: true,
        },
        create: { userId: admin.id },
      });
    }
    await prisma.user.deleteMany({ where: { email: secondaryEmail } });
  });

  it('blocks unauthenticated users from reading or modifying settings and notifications', async () => {
    expect((await request(app).get('/api/settings')).status).toBe(401);
    expect((await request(app).get('/api/notifications')).status).toBe(401);

    // Mutating requests without session are blocked (403 CSRF or 401 Auth)
    const patchProfile = await request(app)
      .patch('/api/settings/profile')
      .set('Cookie', 'coreshift_csrf=dummy')
      .set('X-CSRF-Token', 'dummy')
      .send({ name: 'Hacker' });
    expect(patchProfile.status).toBe(401);

    const patchPrefs = await request(app)
      .patch('/api/settings/preferences')
      .set('Cookie', 'coreshift_csrf=dummy')
      .set('X-CSRF-Token', 'dummy')
      .send({ theme: 'dark' });
    expect(patchPrefs.status).toBe(401);
  });

  it('persists profile edits, validates avatars, and persists theme/system preferences across logout & login', async () => {
    const agent = request.agent(app);
    const loginRes = await agent.post('/api/auth/login').send({
      email: env.demoAdminEmail,
      password: env.demoAdminPassword,
    });
    expect(loginRes.status).toBe(200);
    const csrf = loginRes.body.csrfToken as string;

    // Reject invalid avatar MIME type
    const badMime = await agent
      .patch('/api/settings/profile')
      .set('X-CSRF-Token', csrf)
      .send({
        name: 'Aditya',
        avatarDataUrl: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=',
      });
    expect(badMime.status).toBe(400);

    // Reject oversized avatar (>512 KB)
    const bigB64 = Buffer.alloc(600 * 1024, 65).toString('base64');
    const tooBig = await agent
      .patch('/api/settings/profile')
      .set('X-CSRF-Token', csrf)
      .send({
        name: 'Aditya',
        avatarDataUrl: `data:image/png;base64,${bigB64}`,
      });
    expect(tooBig.status).toBe(400);

    // Valid profile update with PNG avatar
    const okProfile = await agent
      .patch('/api/settings/profile')
      .set('X-CSRF-Token', csrf)
      .send({
        name: 'Aditya Yadav',
        avatarDataUrl: VALID_PNG_DATA_URL,
      });
    expect(okProfile.status).toBe(200);
    expect(okProfile.body.profile.name).toBe('Aditya Yadav');
    expect(okProfile.body.profile.avatarDataUrl).toBe(VALID_PNG_DATA_URL);

    // Persist Dark theme + en-US + YYYY-MM-DD + 25 rows/page
    const prefRes = await agent
      .patch('/api/settings/preferences')
      .set('X-CSRF-Token', csrf)
      .send({
        theme: 'dark',
        dateFormat: 'YYYY-MM-DD',
        numberFormat: 'en-US',
        tableRowsPerPage: 25,
        defaultChartRange: 'monthly',
      });
    expect(prefRes.status).toBe(200);
    expect(prefRes.body.settings.theme).toBe('dark');
    expect(prefRes.body.settings.numberFormat).toBe('en-US');

    // Logout and login again — settings and profile must survive
    await agent.post('/api/auth/logout').set('X-CSRF-Token', csrf);
    const relogin = await agent.post('/api/auth/login').send({
      email: env.demoAdminEmail,
      password: env.demoAdminPassword,
    });
    expect(relogin.status).toBe(200);
    expect(relogin.body.user.name).toBe('Aditya Yadav');
    expect(relogin.body.user.avatarDataUrl).toBe(VALID_PNG_DATA_URL);
    expect(relogin.body.settings.theme).toBe('dark');
    expect(relogin.body.settings.dateFormat).toBe('YYYY-MM-DD');
    expect(relogin.body.settings.numberFormat).toBe('en-US');
    expect(relogin.body.settings.tableRowsPerPage).toBe(25);
  });

  it('rejects invalid password changes, invalidates old sessions on valid password change, and enforces ownership', async () => {
    // Login Session 1 (will be invalidated when Session 2 changes password)
    const oldSessionAgent = request.agent(app);
    const s1 = await oldSessionAgent.post('/api/auth/login').send({
      email: env.demoAdminEmail,
      password: env.demoAdminPassword,
    });
    expect(s1.status).toBe(200);

    // Login Session 2
    const activeAgent = request.agent(app);
    const s2 = await activeAgent.post('/api/auth/login').send({
      email: env.demoAdminEmail,
      password: env.demoAdminPassword,
    });
    const csrf2 = s2.body.csrfToken as string;

    // Invalid current password rejected
    const wrongCurrent = await activeAgent
      .post('/api/settings/change-password')
      .set('X-CSRF-Token', csrf2)
      .send({
        currentPassword: 'WrongPassword123',
        newPassword: 'NewSecurePassword@99',
        confirmPassword: 'NewSecurePassword@99',
      });
    expect(wrongCurrent.status).toBe(400);

    // Mismatched confirmation rejected
    const mismatch = await activeAgent
      .post('/api/settings/change-password')
      .set('X-CSRF-Token', csrf2)
      .send({
        currentPassword: env.demoAdminPassword,
        newPassword: 'NewSecurePassword@99',
        confirmPassword: 'DifferentPassword@99',
      });
    expect(mismatch.status).toBe(400);

    // Valid password change
    const newPass = 'CoreShiftNew@2027';
    const okChange = await activeAgent
      .post('/api/settings/change-password')
      .set('X-CSRF-Token', csrf2)
      .send({
        currentPassword: env.demoAdminPassword,
        newPassword: newPass,
        confirmPassword: newPass,
      });
    expect(okChange.status).toBe(200);
    expect(okChange.body.passwordUpdatedAt).toBeTruthy();

    // Verify Session 1 (old cookie) is now rejected (401)!
    const oldCheck = await oldSessionAgent.get('/api/auth/me');
    expect(oldCheck.status).toBe(401);

    // Verify Session 2 still works with rotated cookie and old password no longer works
    const activeCheck = await activeAgent.get('/api/settings');
    expect(activeCheck.status).toBe(200);
    expect(activeCheck.body.profile.passwordUpdatedAt).toBeTruthy();

    const oldPassLogin = await request(app).post('/api/auth/login').send({
      email: env.demoAdminEmail,
      password: env.demoAdminPassword,
    });
    expect(oldPassLogin.status).toBe(401);

    // Cross-user ownership check: create User B, verify User B gets 403 on User A's session & notification
    const secHash = await bcrypt.hash('Secondary@2026', 10);
    await prisma.user.upsert({
      where: { email: secondaryEmail },
      update: { passwordHash: secHash },
      create: {
        email: secondaryEmail,
        name: 'Peer Reviewer',
        role: 'AUDITOR',
        passwordHash: secHash,
      },
    });

    const userBAgent = request.agent(app);
    const loginB = await userBAgent.post('/api/auth/login').send({
      email: secondaryEmail,
      password: 'Secondary@2026',
    });
    expect(loginB.status).toBe(200);
    const csrfB = loginB.body.csrfToken as string;

    const userASessionId = activeCheck.body.activeSessions[0].id as string;
    const crossRevoke = await userBAgent
      .delete(`/api/settings/sessions/${encodeURIComponent(userASessionId)}`)
      .set('X-CSRF-Token', csrfB);
    expect(crossRevoke.status).toBe(403);

    const userANotifId = activeCheck.body.notifications[0]?.id as number | undefined;
    if (userANotifId) {
      const crossRead = await userBAgent
        .patch(`/api/notifications/${userANotifId}/read`)
        .set('X-CSRF-Token', csrfB);
      expect(crossRead.status).toBe(403);
    }

    // Notification preferences & mark-all-read on activeAgent
    const disableNotif = await activeAgent
      .patch('/api/settings/preferences')
      .set('X-CSRF-Token', csrf2)
      .send({ notifyProductStatus: false });
    expect(disableNotif.status).toBe(200);
    expect(disableNotif.body.settings.notifyProductStatus).toBe(false);

    const readAll = await activeAgent
      .post('/api/notifications/read-all')
      .set('X-CSRF-Token', csrf2);
    expect(readAll.status).toBe(200);

    // Logout all sessions
    const logoutAll = await activeAgent
      .post('/api/settings/logout-all')
      .set('X-CSRF-Token', csrf2);
    expect(logoutAll.status).toBe(200);
    expect((await activeAgent.get('/api/auth/me')).status).toBe(401);
  });
});
