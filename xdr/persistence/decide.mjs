const PATTERNS = Object.freeze([
  {
    id: 'unsigned_service',
    name: 'Unsigned Service Persistence',
    mitre: 'T1543'
  },
  {
    id: 'scheduled_task',
    name: 'Suspicious Scheduled Task',
    mitre: 'T1053'
  },
  {
    id: 'startup_entry',
    name: 'Suspicious Startup Entry',
    mitre: 'T1543'
  },
  {
    id: 'combined_persistence',
    name: 'Combined Persistence Indicators',
    mitre: 'T1543'
  }
]);

function result(confidence, reason) {
  return {
    action: confidence >= 0.85
      ? 'block'
      : confidence >= 0.5
        ? 'alert'
        : 'record',
    confidence,
    reason
  };
}

export function decide(alert) {
  if (!alert || typeof alert !== 'object') {
    return result(0.1, 'Invalid event');
  }

  const description = String(alert.rule?.description ?? '');
  const data = alert.data ?? {};
  const tags = Array.isArray(alert.rule?.mitre)
    ? alert.rule.mitre : [];

  const path = String(data.path ?? '');
  const level = Number(alert.rule?.level ?? 0);

  if (!Number.isFinite(level) || level <= 0) {
    return result(0.1, 'Invalid severity');
  }

  if (!tags.includes('T1543') && !tags.includes('T1053')) {
    return result(0.1, 'No persistence indicator');
  }

  const tempPath = /temp|tmp|임시/i.test(path);
  const unsigned = /서명 없|서명이 없|서명되지 않음/i.test(description);
  const repeated = /연속|반복|3건/i.test(description);
  const combined = /함께 가리킵니다|같은 임시 파일/i.test(description);
  const startup = /시작 폴더|시작 프로그램|시작 항목/i.test(description);
  const service = /서비스 등록|새 서비스|서비스 실행 파일|서비스가 다시 켜도/i.test(description);
  const task = /예약 작업/i.test(description);
  const suspiciousTask = /임의 문자열|수업 시간 밖/i.test(description);

  if (
    (combined || (service && unsigned && tempPath) ||
      (task && suspiciousTask && tempPath) ||
      (service && repeated) || (service && unsigned) || (startup && /평소 목록에 없는/i.test(description)) || (service && /평소 목록에 없는/i.test(description))) &&
    level >= 10
  ) {
    return result(0.95, 'Clear Persistence Indicator');
  }

  if (
    unsigned || tempPath || repeated ||
    combined || startup || suspiciousTask ||
    (service && task) || (level >= 5 && /서비스|예약 작업|시작 항목|시작 폴더/i.test(description))
  ) {
    return result(0.65, 'Suspicious Persistence Activity');
  }

  return result(0.1, 'Normal Persistence Activity');
}
