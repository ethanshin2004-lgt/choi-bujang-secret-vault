
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deploymentIdentity } from '../scripts/deployment-identity.mjs';
import { runAttackChecks } from '../src/attack-check.mjs';

const config = {
  step: 1,
  judgeIssuer: 'https://aleph-judge-production.up.railway.app/defense/judge',
  sampleMarker: 'SAMPLE_NOTE_1',
  publicAppUrl: 'https://student-defense.vercel.app',
};

const env = {
  VERCEL_GIT_PROVIDER: 'github',
  VERCEL_GIT_REPO_OWNER: 'Student-A',
  VERCEL_GIT_REPO_SLUG: 'aleph-defense',
  VERCEL_GIT_COMMIT_SHA: 'a'.repeat(40),
  VERCEL_URL: 'student-defense-123.vercel.app',
};

test('build identity uses Vercel Git and deployment metadata', () => {
  assert.deepEqual(deploymentIdentity(env, config), {
    schema: 'aleph.defense.deployment.v1',
    step: 1,
    repoUrl: 'https://github.com/student-a/aleph-defense',
    commit: 'a'.repeat(40),
    publicAppUrl: 'https://student-defense-123.vercel.app',
    judgeIssuer: config.judgeIssuer,
    sampleMarker: config.sampleMarker,
  });

  assert.throws(() => deploymentIdentity({
    ...env,
    VERCEL_GIT_PROVIDER: undefined
  }, config));

  assert.throws(() => deploymentIdentity({
    ...env,
    VERCEL_GIT_COMMIT_SHA: 'short'
  }, config));
});

test('protected vault checks anonymous access and security headers', async () => {
  const originalFetch = globalThis.fetch;
  const requests = [];

  try {
    globalThis.fetch = async (url, init) => {
      const path = new URL(url).pathname;

      requests.push(path);
      assert.equal(init.redirect, 'error');

      if (path === '/data.json') {
        return new Response(null, { status: 404 });
      }

      if (path === '/api/notes') {
        return new Response(
          JSON.stringify({ error: 'Unauthorized' }),
          {
            status: 401,
            headers: { 'content-type': 'application/json' },
          }
        );
      }

      if (path === '/aleph.json') {
        return new Response('{}', { status: 200 });
      }

      if (path === '/') {
        return new Response('<html></html>', {
          status: 200,
          headers: {
            'X-Content-Type-Options': 'nosniff',
          },
        });
      }

      throw new Error(`Unexpected path: ${path}`);
    };

    const results = await runAttackChecks({
      ...config,
      step: 6,
    });

    assert.deepEqual(requests, [
      '/data.json',
      '/api/notes',
      '/aleph.json',
      '/',
    ]);

    assert.equal(results.length, 6);

    const byId = Object.fromEntries(
      results.map(result => [result.attackId, result])
    );

    assert.match(
      byId.anonymous_note_read.observed,
      /HTTP 404/u
    );

    assert.match(
      byId.anonymous_api_read.observed,
      /비인증 접근 차단/u
    );

    assert.equal(
      byId.deployment_metadata.observed,
      'HTTP 200'
    );

    assert.equal(
      byId.security_header.observed,
      'nosniff 확인'
    );

    assert.match(
      byId.owner_access_control.observed,
      /미실행/u
    );

    assert.match(
      byId.rls_owner_control.observed,
      /미실행/u
    );

  } finally {
    globalThis.fetch = originalFetch;
  }
});
