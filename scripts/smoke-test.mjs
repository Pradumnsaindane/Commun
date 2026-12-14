#!/usr/bin/env node

/**
 * Commun.dev Deployment & Environment Smoke Test Suite
 * Validates critical public surfaces, SEO endpoints, protected route redirection guards,
 * and security boundaries against deployed environments (preview/staging/production).
 *
 * Usage:
 *   node scripts/smoke-test.mjs --url=https://staging.commun.dev
 *   TARGET_URL=https://commun.dev node scripts/smoke-test.mjs
 */

const args = process.argv.slice(2);
const urlArg = args.find((arg) => arg.startsWith('--url='));
const baseUrlRaw = urlArg ? urlArg.split('=')[1] : (process.env.TARGET_URL || process.env.SMOKE_TEST_URL);

if (!baseUrlRaw || baseUrlRaw.trim() === '') {
  console.error('\n❌ ERROR: No target deployment URL configured.');
  console.error('Please specify a target URL using:');
  console.error('  --url=https://your-deployment-url.vercel.app');
  console.error('  or set the TARGET_URL environment variable.\n');
  process.exit(1);
}

const baseUrl = baseUrlRaw.trim().replace(/\/+$/, '');

console.log(`\n======================================================`);
console.log(`🚀 Commun.dev Smoke Test Suite`);
console.log(`🎯 Target Deployment URL: ${baseUrl}`);
console.log(`🕒 Timestamp:             ${new Date().toISOString()}`);
console.log(`======================================================\n`);

let passedCount = 0;
let failedCount = 0;
let blockedCount = 0;

/**
 * Run a single smoke test check
 * @param {string} name
 * @param {() => Promise<{ pass: boolean; details?: string }>} fn
 */
async function runCheck(name, fn) {
  process.stdout.write(`• Checking ${name}... `);
  try {
    const result = await fn();
    if (result.pass) {
      console.log(`✅ PASS ${result.details ? `(${result.details})` : ''}`);
      passedCount++;
    } else if (result.blocked) {
      console.log(`⏸ BLOCKED: ${result.details || 'Required service is unavailable'}`);
      blockedCount++;
    } else {
      console.log(`❌ FAIL: ${result.details || 'Check failed'}`);
      failedCount++;
    }
  } catch (err) {
    console.log(`❌ ERROR: ${err.message}`);
    failedCount++;
  }
}

async function fetchWithRetry(url, options = {}, retries = 2, delayMs = 1500) {
  for (let i = 0; i <= retries; i++) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);
      const res = await fetch(url, { ...options, signal: controller.signal });
      clearTimeout(timeoutId);
      return res;
    } catch (err) {
      if (err.name === 'AbortError') {
        if (i === retries) throw new Error(`Request timed out after 10000ms: ${url}`);
      } else if (i === retries) {
        throw new Error(`Network failure (${err.message}): ${url}`);
      }
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}

async function main() {
  console.log('--- 1. DEPLOYMENT REACHABILITY & CORE SURFACES ---');

  // Verify deployment is reachable
  await runCheck('Target reachability & landing page (HTTP 200)', async () => {
    const res = await fetchWithRetry(`${baseUrl}/`, { redirect: 'manual' });
    if (res.status === 200) {
      return { pass: true, details: `HTTP 200 OK` };
    }
    return { pass: false, details: `Expected HTTP 200, received HTTP ${res.status}` };
  });

  const publicRoutes = [
    { path: '/news', expected: 200 },
    { path: '/explore', expected: 200 },
    { path: '/discussions', expected: 200 },
    { path: '/learning', expected: 200 },
    { path: '/projects', expected: 200 },
    { path: '/about', expected: 200 },
    { path: '/login', expected: 200 },
    { path: '/register', expected: 200 },
    { path: '/api/health', expected: 200 },
    { path: '/robots.txt', expected: 200, contentType: 'text/plain' },
    { path: '/sitemap.xml', expected: 200, contentType: 'xml' },
  ];

  for (const route of publicRoutes) {
    await runCheck(`Public route ${route.path}`, async () => {
      const res = await fetchWithRetry(`${baseUrl}${route.path}`, { redirect: 'manual' });
      if (res.status !== route.expected) {
        return { pass: false, details: `Expected HTTP ${route.expected}, got ${res.status}` };
      }
      if (route.contentType) {
        const ct = res.headers.get('content-type') || '';
        if (!ct.toLowerCase().includes(route.contentType.toLowerCase())) {
          return { pass: false, details: `Expected Content-Type to contain ${route.contentType}, got "${ct}"` };
        }
      }
      return { pass: true, details: `HTTP ${res.status}` };
    });
  }

  await runCheck('Public developer profile does not redirect to sign-in', async () => {
    const res = await fetchWithRetry(`${baseUrl}/profile/qa-smoke-profile`, { redirect: 'manual' });
    if ([301, 302, 303, 307, 308].includes(res.status) && (res.headers.get('location') || '').includes('/login')) {
      return { pass: false, details: `Public profile redirected to ${res.headers.get('location')}` };
    }
    return { pass: [200, 404].includes(res.status), details: `HTTP ${res.status}` };
  });

  await runCheck('Legacy community route is public', async () => {
    const res = await fetchWithRetry(`${baseUrl}/community`, { redirect: 'manual' });
    const location = res.headers.get('location') || '';
    if ([301, 302, 303, 307, 308].includes(res.status) && location.includes('/login')) {
      return { pass: false, details: `Community redirected to sign-in: ${location}` };
    }
    return { pass: true, details: `HTTP ${res.status}${location ? ` -> ${location}` : ''}` };
  });

  console.log('\n--- 2. PROTECTED ROUTE REDIRECTION GUARDS ---');

  const protectedRoutes = [
    '/dashboard',
    '/feed',
    '/write',
    '/saved',
    '/notifications',
    '/settings',
    '/moderation',
    '/admin/users',
    '/admin/audit-logs',
  ];

  for (const path of protectedRoutes) {
    await runCheck(`Protected route redirection ${path}`, async () => {
      const res = await fetchWithRetry(`${baseUrl}${path}`, { redirect: 'manual' });
      const isRedirect = [301, 302, 303, 307, 308].includes(res.status);
      const location = res.headers.get('location') || '';

      if (!isRedirect) {
        return { pass: false, details: `Expected HTTP redirect (302/307), received HTTP ${res.status}` };
      }

      let target;
      try {
        target = new URL(location, baseUrl);
      } catch {
        return { pass: false, details: `Redirect location is not a valid URL: "${location}"` };
      }

      if (target.origin !== new URL(baseUrl).origin) {
        return { pass: false, details: `Protected route redirected off-site: "${location}"` };
      }

      if (!['/login', '/register'].includes(target.pathname)) {
        return {
          pass: false,
          details: `Expected redirect to '/login' or '/register', got "${location}"`,
        };
      }

      if (target.searchParams.get('next') !== path) {
        return {
          pass: false,
          details: `Expected a safe next=${path} return path, got "${location}"`,
        };
      }

      return { pass: true, details: `HTTP ${res.status} -> ${target.pathname} (return path preserved)` };
    });
  }

  console.log('\n--- 3. API AUTH & GUARD BOUNDARIES ---');

  // Verify /api/notifications returns HTTP 401 when unauthenticated
  await runCheck('Unauthenticated protected endpoint /api/notifications (HTTP 401)', async () => {
    const res = await fetchWithRetry(`${baseUrl}/api/notifications`, {
      method: 'GET',
    });
    if (res.status === 401) {
      return { pass: true, details: `HTTP 401 Unauthorized (Auth guard intact)` };
    }
    if (res.status === 503) {
      return { blocked: true, details: 'Backend is unavailable, so the authentication assertion could not run.' };
    }
    return { pass: false, details: `Expected HTTP 401, received HTTP ${res.status}` };
  });

  // Verify /api/feedback returns HTTP 401 when unauthenticated
  await runCheck('Unauthenticated protected endpoint /api/feedback (HTTP 401)', async () => {
    const res = await fetchWithRetry(`${baseUrl}/api/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'smoke-test ping' }),
    });
    if (res.status === 401) {
      return { pass: true, details: `HTTP 401 Unauthorized (Auth guard intact)` };
    }
    if (res.status === 503) {
      return { blocked: true, details: 'Backend is unavailable, so the authentication assertion could not run.' };
    }
    return { pass: false, details: `Expected HTTP 401, received HTTP ${res.status}` };
  });

  console.log('\n--- 4. SECURITY HEADERS BASELINE ---');

  await runCheck('Baseline security headers on /', async () => {
    const res = await fetchWithRetry(`${baseUrl}/`);
    const xContentType = res.headers.get('x-content-type-options');
    const xFrame = res.headers.get('x-frame-options');
    const poweredBy = res.headers.get('x-powered-by');

    const missing = [];
    if (xContentType !== 'nosniff') missing.push('X-Content-Type-Options');
    if (xFrame !== 'SAMEORIGIN') missing.push('X-Frame-Options');
    if (poweredBy) missing.push('X-Powered-By should be absent');

    return {
      pass: missing.length === 0,
      details: missing.length ? `Missing or incorrect: ${missing.join(', ')}` : 'Security headers verified; framework banner disabled',
    };
  });

  console.log(`\n======================================================`);
  console.log(`📊 Smoke Test Summary:`);
  console.log(`   Passed: ${passedCount}`);
  console.log(`   Blocked: ${blockedCount}`);
  console.log(`   Failed: ${failedCount}`);
  console.log(`======================================================\n`);

  if (failedCount > 0) {
    process.exit(1);
  } else if (blockedCount > 0) {
    process.exit(2);
  } else {
    process.exit(0);
  }
}

main().catch((err) => {
  console.error(`\n💥 Fatal smoke test runner exception:`, err);
  process.exit(1);
});
