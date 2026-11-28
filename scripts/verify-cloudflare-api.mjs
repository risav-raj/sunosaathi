import assert from 'node:assert/strict';

const baseUrl = (process.argv[2] || 'http://127.0.0.1:3000').replace(/\/+$/, '');
const checkDemoAdmin = process.argv.includes('--demo');

async function api(path, options = {}, token = null) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers,
  });
  const text = await response.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { raw: text };
  }
  return { status: response.status, json };
}

async function run() {
  console.log(`Verifying Cloudflare Pages + D1 API at ${baseUrl} (demo=${checkDemoAdmin})...`);

  // 1. Public health check (must stay minimal — zero internal DB/LLM disclosure)
  const health = await api('/api/health');
  assert.equal(health.status, 200, `Expected 200 from /api/health, got ${health.status}`);
  assert.equal(health.json?.ok, true);
  assert.equal(health.json?.status, 'operational');
  assert.equal(health.json?.databaseName, undefined);
  assert.equal(health.json?.llmModel, undefined);
  console.log('✓ GET /api/health passed (minimal operational status, zero internal leakage)');

  // 1b. Hidden admin entry resolution + AI assist check
  const invalidAdminCheck = await api('/api/portal/resolve-admin-entry', {
    method: 'POST',
    body: JSON.stringify({ pathname: '/unknown-guess', hostname: 'sunosaathi.pages.dev' }),
  });
  assert.equal(invalidAdminCheck.status, 200);
  assert.equal(invalidAdminCheck.json?.isAdminLoginRoute, false);
  assert.equal(invalidAdminCheck.json?.isAdminDomain, false);

  const aiCheck = await api('/api/ai/assist', {
    method: 'POST',
    body: JSON.stringify({
      message: 'Mere ilake me streetlight kharab hai',
      step: 'problem_description',
      language: 'auto',
    }),
  });
  assert.equal(aiCheck.status, 200);
  assert.equal(typeof aiCheck.json?.assisted, 'boolean');
  assert.equal(aiCheck.json?.model, undefined);
  assert.equal(aiCheck.json?.provider, undefined);
  console.log(`✓ Admin gateway guard & AI assist check passed (assisted=${aiCheck.json?.assisted})`);

  const authCfg = await api('/api/auth/config');
  assert.equal(authCfg.status, 200);
  assert.equal(typeof authCfg.json?.elevenLabsEnabled, 'boolean');
  if (!checkDemoAdmin) {
    const blockedDemo = await api('/api/auth/demo', {
      method: 'POST',
      body: JSON.stringify({ role: 'admin' }),
    });
    assert.equal(blockedDemo.status, 403, 'Demo admin must stay locked in production by default');
  }

  // 2. Register two independent citizens
  const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const regA = await api('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      email: `verify_a_${suffix}@example.com`,
      password: 'password123',
      name: 'Citizen Verify A',
      preferredLanguage: 'en',
    }),
  });
  assert.equal(regA.status, 201, `Citizen A register failed: ${JSON.stringify(regA.json)}`);
  const tokenA = regA.json.token;
  assert.ok(tokenA);
  assert.equal(regA.json.user.role, 'citizen');

  const regB = await api('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      email: `verify_b_${suffix}@example.com`,
      password: 'password123',
      name: 'Citizen Verify B',
      preferredLanguage: 'hi',
    }),
  });
  assert.equal(regB.status, 201, `Citizen B register failed: ${JSON.stringify(regB.json)}`);
  const tokenB = regB.json.token;
  console.log('✓ Citizen registration & RBAC role assignment passed');

  // 3. Citizen A creates complaint
  const created = await api(
    '/api/complaints',
    {
      method: 'POST',
      body: JSON.stringify({
        category: 'road_damage',
        description: 'Large pothole near water tank causing traffic congestion and waterlogging.',
        locationText:
          'House 42, Lane 3, Opposite Old Water Tank, Kanke Road, Ward 7, Ranchi 834008',
        preferredLanguage: 'en',
        latitude: 23.38,
        longitude: 85.32,
      }),
    },
    tokenA
  );
  assert.equal(created.status, 201, `Create complaint failed: ${JSON.stringify(created.json)}`);
  const complaintId = created.json?.complaintId;
  assert.match(complaintId, /^SS-\d{4}-\d{6}$/);
  console.log(`✓ POST /api/complaints passed (${complaintId})`);

  // 4. Owner access returns full private view; Citizen B receives only PII-free public view
  const ownerTrack = await api(`/api/complaints/${complaintId}`, {}, tokenA);
  assert.equal(ownerTrack.status, 200);
  assert.equal(ownerTrack.json.kind, 'full');
  assert.ok(ownerTrack.json.complaint.description);

  const otherCitizenTrack = await api(`/api/complaints/${complaintId}`, {}, tokenB);
  assert.equal(otherCitizenTrack.status, 200);
  assert.equal(otherCitizenTrack.json.kind, 'public');
  assert.equal(otherCitizenTrack.json.complaint, undefined);
  assert.equal(otherCitizenTrack.json.tracking.userId, undefined);
  assert.equal(otherCitizenTrack.json.tracking.description, undefined);
  assert.equal(otherCitizenTrack.json.tracking.latitude, undefined);
  assert.equal(otherCitizenTrack.json.tracking.photoUrl, undefined);

  const citizenBList = await api('/api/complaints', {}, tokenB);
  assert.equal(citizenBList.status, 200);
  assert.equal(
    citizenBList.json.complaints.some((c) => c.complaintId === complaintId),
    false,
    'Citizen A complaint leaked into Citizen B list'
  );
  console.log('✓ Cross-citizen private data isolation passed');

  // 5. Public anonymous tracking strips PII & truncates long address
  const publicTrack = await api(`/api/complaints/${complaintId}`);
  assert.equal(publicTrack.status, 200);
  assert.equal(publicTrack.json.kind, 'public');
  assert.equal(publicTrack.json.tracking.isPublicView, true);
  assert.equal(publicTrack.json.tracking.userId, undefined);
  assert.equal(publicTrack.json.tracking.description, undefined);
  assert.ok(publicTrack.json.tracking.locationSummary.length <= 60);
  console.log('✓ Anonymous tracking PII stripping passed');

  // 6. Citizen blocked from admin endpoints (403)
  const citizenAdminList = await api('/api/admin/complaints', {}, tokenA);
  assert.equal(citizenAdminList.status, 403);
  const citizenAdminPatch = await api(
    `/api/admin/complaints/${complaintId}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status: 'resolved', note: 'Attempted privilege escalation' }),
    },
    tokenA
  );
  assert.equal(citizenAdminPatch.status, 403);
  console.log('✓ Citizen privilege escalation blocked (403 Forbidden)');

  // 6b. Official Registration Isolation + Department Notification + Solve & Wipe Flow
  const publicOffReg = await api('/api/portal/official-register', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Attempt Public Official',
      email: `verify_puboff_${suffix}@example.com`,
      password: 'password123',
      department: 'roads',
      portalPath: '/register',
      hostname: 'sunosaathi.pages.dev',
    }),
  });
  assert.equal(publicOffReg.status, 403, 'Official registration must be blocked on public routes');

  const offReg = await api('/api/portal/official-register', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Roads Verify Officer',
      email: `verify_off_${suffix}@example.com`,
      password: 'password123',
      department: 'roads',
      portalPath: '/',
      hostname: 'sunosaathi-admin.pages.dev',
    }),
  });
  assert.equal(offReg.status, 201, `Official register failed: ${JSON.stringify(offReg.json)}`);
  const officialToken = offReg.json.token;
  assert.equal(offReg.json.user.role, 'official');
  assert.equal(offReg.json.user.department, 'roads');

  const offNotifs = await api('/api/official/notifications', {}, officialToken);
  assert.equal(offNotifs.status, 200);
  assert.ok(
    offNotifs.json.notifications.some((n) => n.complaintId === complaintId),
    'Department official did not receive notification for matching category complaint'
  );

  const offList = await api('/api/official/complaints', {}, officialToken);
  assert.equal(offList.status, 200);
  assert.ok(
    offList.json.complaints.some((c) => c.complaintId === complaintId),
    'Department official did not see assigned complaint'
  );
  console.log('✓ Separated official registration & department notifications passed');

  // 7. Admin demo workflow OR Official Solve & Wipe flow
  if (checkDemoAdmin) {
    const adminLogin = await api('/api/auth/demo', {
      method: 'POST',
      body: JSON.stringify({ role: 'admin' }),
    });
    assert.equal(adminLogin.status, 200, `Admin demo login failed: ${JSON.stringify(adminLogin.json)}`);
    const adminToken = adminLogin.json.token;

    const adminList = await api('/api/admin/complaints', {}, adminToken);
    assert.equal(adminList.status, 200);
    assert.ok(
      adminList.json.complaints.some((c) => c.complaintId === complaintId),
      'Created complaint missing from admin list'
    );

    const statusUpdate = await api(
      `/api/admin/complaints/${complaintId}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({
          status: 'under_review',
          note: 'Verified by API test suite',
        }),
      },
      adminToken
    );
    assert.equal(statusUpdate.status, 200);
    assert.equal(statusUpdate.json.ok, true);
    assert.equal(statusUpdate.json.status, 'under_review');

    const trackedAfterUpdate = await api(`/api/complaints/${complaintId}`);
    assert.equal(trackedAfterUpdate.status, 200);
    assert.equal(trackedAfterUpdate.json.tracking.status, 'under_review');
    assert.ok(trackedAfterUpdate.json.tracking.history.length >= 2);
    console.log('✓ Admin demo workflow & status history update passed');
  } else {
    // Non-demo production verify: Official solves & immediately wipes report + photo + data
    const wipeRes = await api(
      `/api/official/complaints/${complaintId}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({
          status: 'resolved',
          note: 'Solved & verified via API verification suite',
          wipeDataNow: true,
        }),
      },
      officialToken
    );
    assert.equal(wipeRes.status, 200);
    assert.equal(wipeRes.json.wiped, true);

    const afterWipe = await api(`/api/complaints/${complaintId}`);
    assert.equal(afterWipe.status, 404, 'Wiped complaint should no longer exist');
    console.log('✓ Official solve & immediate data wipe passed');
  }

  console.log('ALL CLOUDFLARE API CHECKS PASSED.');
}

run().catch((err) => {
  console.error('Verification failed:', err);
  process.exit(1);
});
