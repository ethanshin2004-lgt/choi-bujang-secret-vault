export async function runAttackChecks(config) {
  const app = new URL(config.publicAppUrl);

  if (app.protocol !== 'https:') {
    throw new Error('HTTPS 배포 주소를 확인하세요.');
  }

  const results = [];

  const options = {
    redirect: 'error',
    signal: AbortSignal.timeout(10000)
  };

  const response = await fetch(
    new URL('/data.json', app), options
  );

  let removed = response.status === 404;

  if (response.ok) {
    try {
      const data = await response.json();
      removed = Array.isArray(data.notes)
        && data.notes.length === 0;
    } catch {
      removed = false;
    }
  }

  results.push({
    attackId: 'anonymous_note_read',
    expected: '정적 파일의 가상 메모 제거',
    observed: removed
      ? `공개 정적 메모 없음 (HTTP ${response.status})`
      : `공개 자료 제거 조건 미충족 (HTTP ${response.status})`
  });

  const api = await fetch(
    new URL('/api/notes', app), options
  );

  let visible = false;

  if (api.ok) {
    try {
      const data = await api.json();
      visible = data.sampleMarker === config.sampleMarker
        && Array.isArray(data.notes)
        && data.notes.length === 4;
    } catch {
      visible = false;
    }
  }

  results.push({
    attackId: 'anonymous_api_read',
    expected: '2단계 공개 API의 남은 약점 확인',
    observed: visible
      ? '비로그인 API에서 가상 메모 4건 조회 가능'
      : `가상 메모 4건 조회 미확인 (HTTP ${api.status})`
  });

  return results;
}