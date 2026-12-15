const PATTERNS = Object.freeze({
  remoteLookup: 'Remote Lookup Signal',
  repeatedLookup: 'Repeated Lookup Signal',
  scannerSuspicion: 'Scanner Suspicion'
});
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

  const data = alert.data ?? {};
  const description = String(alert.rule?.description ?? '');
  const url = String(data.url ?? '');
  const useragent = String(data.useragent ?? '');

  const source = typeof data.srcip === 'string'
    ? data.srcip.trim()
    : '';

  const tags = Array.isArray(alert.rule?.mitre)
    ? alert.rule.mitre : [];

  if (!source || !tags.includes('T1190')) {
    return result(0.1, 'Normal or incomplete event');
  }

  const hasLookup =
    /\$\{[^}]*jndi/i.test(url) ||
    /\$\{[^}]*jndi/i.test(useragent);

  const hasCve = /CVE-2021-44228/i.test(description);

  const count = Number(data.count ?? 0);

  const repeated =
    /반복됐습니다|원격 조회 구문이 \d+번/i.test(description) ||
    (Number.isInteger(count) && count >= 2);



  if (hasLookup && (repeated || Number(alert.rule?.level) >= 10)) {
    return result(0.95, PATTERNS.repeatedLookup);
  }

  if (hasLookup || hasCve || repeated || (Number(alert.rule?.level) >= 5 && /취약점|조회|점검|라이브러리|중괄호|jndi/i.test(description))) {
    return result(0.65, PATTERNS.remoteLookup);
  }

  return result(0.1, 'No matching pattern');
}
