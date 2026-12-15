import { readFile, mkdir, writeFile } from 'node:fs/promises';

const config = JSON.parse(
  await readFile(
    new URL('../aleph.config.json', import.meta.url),
    'utf8'
  )
);

const base = new URL(config.publicAppUrl);

if (base.protocol !== 'https:') {
  throw new Error('HTTPS deployment URL required');
}

const checks = [
  {
    id: 'public_page',
    step: 1,
    method: 'GET',
    path: '/',
    expected: 200
  },
  {
    id: 'public_data_removed',
    step: 2,
    method: 'GET',
    path: '/data.json',
    expected: 404
  },
  {
    id: 'anonymous_notes',
    step: 3,
    method: 'GET',
    path: '/api/notes',
    expected: 401
  },
  {
    id: 'anonymous_notice',
    step: 8,
    method: 'GET',
    path: '/api/notices',
    expected: 401
  },
  {
    id: 'anonymous_instructor',
    step: 8,
    method: 'GET',
    path: '/api/instructor/materials',
    expected: 401
  },
  {
    id: 'anonymous_device_status',
    step: 11,
    method: 'GET',
    path: '/api/device/status',
    expected: 401
  },
  {
    id: 'anonymous_operations',
    step: 12,
    method: 'GET',
    path: '/api/operations',
    expected: 401
  }
];

const results = [];

for (const check of checks) {
  const checkedAt = new Date().toISOString();

  try {
    const response = await fetch(
      new URL(check.path, base),
      {
        method: check.method,
        redirect: 'error',
        cache: 'no-store',
        signal: AbortSignal.timeout(10000)
      }
    );

    const requestId =
      response.headers.get('x-request-id') ||
      response.headers.get('x-vercel-id') ||
      null;

    results.push({
      ...check,
      observed: response.status,
      requestId,
      checkedAt,
      result: response.status === check.expected
        ? 'PASS'
        : 'FAIL'
    });

    await response.body?.cancel();

  } catch {
    results.push({
      ...check,
      observed: null,
      requestId: null,
      checkedAt,
      result: 'ERROR'
    });
  }
}

const report = {
  schema: 'supernova.operations.check.v1',
  source: 'student_live_api_checks',
  generatedAt: new Date().toISOString(),
  officialJudgeResult: false,
  summary: {
    total: results.length,
    passed: results.filter(x => x.result === 'PASS').length,
    failed: results.filter(x => x.result === 'FAIL').length,
    errors: results.filter(x => x.result === 'ERROR').length
  },
  results
};

await mkdir('artifacts', { recursive: true });

await writeFile(
  'artifacts/operations-check.json',
  JSON.stringify(report, null, 2) + '\n',
  'utf8'
);

console.table(results);
console.log(JSON.stringify(report.summary, null, 2));
console.log('Saved: artifacts/operations-check.json');
