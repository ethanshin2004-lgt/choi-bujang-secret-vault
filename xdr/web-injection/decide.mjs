const PATTERNS = Object.freeze([
  {
    id: 'sql_injection',
    name: 'SQL Injection',
    evidence: 'MITRE ATT&CK T1190'
  },
  {
    id: 'script_injection',
    name: 'Script Injection',
    evidence: 'MITRE ATT&CK T1190'
  },
  {
    id: 'path_traversal',
    name: 'Path Traversal',
    evidence: 'MITRE ATT&CK T1190'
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
    ? alert.rule.mitre : [];

  if (!tags.includes('T1190')) {
    return result(0.1, 'No matching pattern');
  }

  const rawUrl = String(alert.data?.url ?? '');
  let decodedUrl = rawUrl;

  try {
    decodedUrl = decodeURIComponent(rawUrl);
  } catch {
    decodedUrl = rawUrl;
  }

  const description = String(
    alert.rule?.description ?? ''
  );

  let pattern = null;

  if (/SQL/i.test(decodedUrl) || /SQL|쿼리/i.test(description)) {
    pattern = PATTERNS[0];
  } else if (/XSS|script/i.test(decodedUrl) || /XSS|스크립트|script/i.test(description)) {
    pattern = PATTERNS[1];
  } else if ((decodedUrl.includes('../') || (/경로/i.test(description) && /repeat/i.test(decodedUrl))) || /traversal|상위 경로|디렉터리/i.test(description)) {
    pattern = PATTERNS[2];
  }

  const reason = pattern?.name ??
    (/경로/i.test(description) ? 'Path Traversal Suspicion' : 'T1190 Web Injection Suspicion');

  const request = alert.data?.url;
  const validRequest =
    typeof request === 'string' &&
    request.trim().length > 0;

  const level = Number(alert.rule?.level ?? 0);
  const count = Number(alert.data?.count ?? 0);

  if (
    validRequest && pattern &&
    level >= 10 &&
    Number.isInteger(count) &&
    count > 1 &&
    typeof alert.data?.srcip === 'string' &&
    alert.data.srcip.trim() !== ''
  ) {
    return result(0.9, reason);
  }

  return result(0.65, reason);
}
