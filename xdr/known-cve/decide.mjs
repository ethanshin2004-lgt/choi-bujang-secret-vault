const SOURCE_HISTORY = new Map();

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

  const previous = SOURCE_HISTORY.get(source) ?? false;

  if (hasLookup) {
    SOURCE_HISTORY.set(source, true);
  }

  if (hasLookup && (repeated || previous)) {
    return result(0.95, 'Repeated JNDI Lookup');
  }

  if (hasLookup || hasCve || repeated) {
    return result(0.65, 'CVE Activity Suspicion');
  }

  return result(0.1, 'No matching pattern');
}
