import { spawnSync } from 'node:child_process';
import { detect } from './detect.mjs';
import { checkDetection } from '../scripts/detect-test.mjs';
export async function runAttackChecks(config) {
  const app = new URL(config.publicAppUrl);

  if (app.protocol !== 'https:') {
    throw new Error('HTTPS 배포 주소를 확인하세요.');
  }

  const results = [];

  async function request(path, options = {}) {
    return fetch(new URL(path, app), {
      redirect: 'error',
      signal: AbortSignal.timeout(10000),
      ...options
    });
  }

  const response = await request('/data.json');

  results.push({
    attackId: 'anonymous_note_read',
    expected: '공개 정적 메모 파일 제거',
    observed: response.status === 404
      ? '공개 정적 파일 없음 (HTTP 404)'
      : `제거 조건 미충족 (HTTP ${response.status})`
  });

  const api = await request('/api/notes');

const contentType = api.headers.get('content-type') || '';

const errorBody = contentType.includes('application/json')
  ? await api.json().catch(() => null)
  : null;

const denied =
  [401, 403].includes(api.status) &&
  typeof errorBody?.error === 'string' &&
  errorBody.error.trim().length > 0;

  results.push({
    attackId: 'anonymous_api_read',
    expected: '비인증 메모 조회 차단 및 JSON 오류 응답',
    observed: denied
      ? `비인증 접근 차단 (HTTP ${api.status})`
      : `차단 조건 미충족 (HTTP ${api.status})`
  });

  const metadata = await request('/aleph.json');

  results.push({
    attackId: 'deployment_metadata',
    expected: '배포 식별 정보 응답',
    observed: `HTTP ${metadata.status}`
  });

  const page = await request('/');
  const nosniff = page.headers.get(
    'X-Content-Type-Options'
  );

  results.push({
    attackId: 'security_header',
    expected: 'X-Content-Type-Options: nosniff',
    observed: nosniff === 'nosniff'
      ? 'nosniff 확인'
      : 'nosniff 미확인'
  });
results.push({
  attackId: 'owner_access_control',
  expected: '상대방 메모 접근 및 소유자 변경 거부',
  observed: '개별 API 거부 요청 미실행'
});

results.push({
  attackId: 'rls_owner_control',
  expected: 'RLS 기반 본인 행 접근 제한',
  observed: '정책 및 GRANT 확인, 행 단위 시험 미실행'
});
  if (config.step >= 8) {
    const checks = [
      ['anonymous_notice_read', '/api/notices', 'GET'],
      ['anonymous_notice_write', '/api/notices', 'PUT'],
      ['anonymous_instructor_read', '/api/instructor/materials', 'GET']
    ];

    for (const [attackId, path, method] of checks) {
      const response = await request(path, { method });

      results.push({
        attackId,
        expected: 'Unauthenticated access denied',
        observed: `HTTP ${response.status}`
      });
    }
  }

  if (config.step >= 9) {
    const detectionResults = await checkDetection(detect);

    const passed = detectionResults.filter(
      item => item.passed
    ).length;

    results.push({
      attackId: 'burst_read_detection',
      expected: 'Local synthetic detection tests pass',
      observed: `${passed}/${detectionResults.length} PASS (local fixture only)`
    });

    results.push({
      attackId: 'live_revocation',
      expected: 'Normal device retained and suspicious access reviewed',
      observed: 'Live engine integration and revocation not tested'
    });
  }
  if (config.step >= 10) {
    const restoreTests = spawnSync(
      process.execPath,
      ['--test', 'test/restore-note.test.mjs'],
      { encoding: 'utf8', timeout: 30000 }
    );

    results.push({
      attackId: 'restore_backup_validation',
      expected: 'Local restore validation tests pass',
      observed: restoreTests.status === 0
        ? 'PASS (local synthetic tests only)'
        : 'FAIL or execution error'
    });
  }
    if (config.step >= 11) {
    const deviceTests = spawnSync(
      process.execPath,
      ['--test', 'test/device-auth.test.mjs'],
      { encoding: 'utf8', timeout: 30000 }
    );

    results.push({
      attackId: 'device_approval_validation',
      expected: 'Local device approval tests pass',
      observed: deviceTests.status === 0
        ? 'PASS (local synthetic tests only)'
        : 'FAIL or execution error'
    });
  }
  if (config.step >= 12) {
    const operations = await request('/api/operations');

    results.push({
      attackId: 'anonymous_operations_read',
      expected: 'Unauthenticated operations access denied',
      observed: `HTTP ${operations.status}`
    });

    const operationsTests = spawnSync(
      process.execPath,
      ['--test', 'test/operations.test.mjs'],
      { encoding: 'utf8', timeout: 30000 }
    );

    results.push({
      attackId: 'operations_summary_validation',
      expected: 'Operations summary unit tests pass',
      observed: operationsTests.status === 0
        ? 'PASS (local unit tests only)'
        : 'FAIL or execution error'
    });

    results.push({
      attackId: 'official_defense_verification',
      expected: 'Official defense results verified separately',
      observed: 'Official 41-case judge results not verified'
    });
  }

  return results;
}
