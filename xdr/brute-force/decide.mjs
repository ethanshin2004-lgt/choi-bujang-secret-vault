const PATTERNS = Object.freeze([
  {
    id: 'repeated_login_failures',
    name: 'Repeated Login Failures',
    evidence: 'MITRE ATT&CK T1110.001'
  },
  {
    id: 'multi_account_failures',
    name: 'Multi-account Login Failures',
    evidence: 'MITRE ATT&CK T1110.003'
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
    return result(0, 'Invalid event');
  }

  const tags = Array.isArray(alert.rule?.mitre)
    ? alert.rule.mitre
    : [];

  const relevant = tags.some(tag =>
    typeof tag === 'string' &&
    (tag === 'T1110' || tag.startsWith('T1110.'))
  );

  if (!relevant) {
    return result(0.1, 'No matching pattern');
  }

  const description = String(alert.rule?.description ?? '');

  const pattern = (tags.includes('T1110.003') || /여러 계정|서로 다른 계정|계정 이름을 바꿔|계정\s*\d+개/.test(description))
    ? PATTERNS[1]
    : PATTERNS[0];

  const level = Number(alert.rule?.level ?? 0);

  if (level >= 10) {
    return result(0.9, pattern.name);
  }

  return result(0.65, pattern.name);
}
