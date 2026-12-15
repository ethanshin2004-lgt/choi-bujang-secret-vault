import { readFile } from 'node:fs/promises';

const fixtureUrl = new URL(
  '../fixtures/brute-force.json',
  import.meta.url
);

function safeText(value) {
  if (typeof value !== 'string') return null;

  if (/password|passwd|secret|token|bearer|private.key|api.key/i.test(value)) {
    return '[REDACTED]';
  }

  return value.slice(0, 300);
}

export async function readAlerts() {
  const fixture = JSON.parse(
    await readFile(fixtureUrl, 'utf8')
  );

  if (
    fixture.schema !== 'aleph.xdr.fixture.v1' ||
    fixture.moduleKey !== 'brute-force' ||
    !Array.isArray(fixture.alerts)
  ) {
    throw new Error('Invalid fixture format');
  }

  return fixture.alerts.map(alert => ({
    timestamp: safeText(alert.timestamp),
    sourceIp: safeText(alert.data?.srcip),
    account: safeText(alert.data?.srcuser),
    level: Number.isFinite(alert.rule?.level)
      ? alert.rule.level
      : null,
    description: safeText(alert.rule?.description)
  }));
}
