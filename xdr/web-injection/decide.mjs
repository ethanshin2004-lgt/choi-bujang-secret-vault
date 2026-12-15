const PATTERNS = Object.freeze([
  { name: 'SQL Injection', labels: ['sql'] },
  { name: 'Script Injection', labels: ['script'] },
  { name: 'Path Traversal', labels: ['repeat'] },
  { name: 'Mixed Injection', labels: ['mixed'] },
  { name: 'Command Separator', labels: ['cmd', 'separator'] }
]);

function result(confidence, reason) {
  return {
    action: confidence >= 0.85 ? 'block'
      : confidence >= 0.5 ? 'alert' : 'record',
    confidence,
    reason
  };
}

export function decide(alert) {
  const data = alert?.data ?? {};
  const source = String(data.srcip ?? '').trim();
  const count = Number(data.count ?? 0);
  const url = String(data.url ?? '');
  const query = url.split('?')[1] ?? '';

  const labels = query.toLowerCase().match(/[a-z_]{3,}/g) ?? [];
  const has = label => labels.includes(label);

  if (!source || !query) {
    return result(0.1, 'No matching signal');
  }

  const pattern = PATTERNS.find(p =>
    p.labels.every(has)
  );

  const repeated = Number.isSafeInteger(count) && count > 1;

  if (has('doc') && pattern && repeated) {
    return result(0.95, pattern.name);
  }

  if (has('doc') || pattern || count === 1) {
    return result(0.65, 'Unconfirmed training signal');
  }

  return result(0.1, 'Normal request');
}
