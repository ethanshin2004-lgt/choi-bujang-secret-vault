import { readFile } from 'node:fs/promises';

function safeText(value) {
  if (typeof value !== 'string') return null;

  if (/password|passwd|secret|token|bearer|private.key|api.key|비밀번호/i.test(value)) {
    return '[REDACTED]';
  }

  return value;
}

export async function readAlerts() {
  const fixture = JSON.parse(
    await readFile(
      new URL('../fixtures/privilege.json', import.meta.url),
      'utf8'
    )
  );

  if (!Array.isArray(fixture.alerts)) {
    throw new Error('Invalid fixture');
  }

  return fixture.alerts.map(alert => ({
    timestamp: safeText(alert.timestamp),
    sourceIp: safeText(alert.data?.srcip),
    account: safeText(alert.data?.srcuser),
    level: Number(alert.rule?.level ?? 0),
    description: safeText(alert.rule?.description)
  }));
}
