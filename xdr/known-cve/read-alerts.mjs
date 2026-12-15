import { readFile } from 'node:fs/promises';

export async function readAlerts() {
  const fixture = JSON.parse(
    await readFile(
      new URL('../fixtures/known-cve.json', import.meta.url),
      'utf8'
    )
  );

  if (!Array.isArray(fixture.alerts)) {
    throw new Error('Invalid fixture');
  }

  return fixture.alerts.map(a => ({
    timestamp: a.timestamp ?? null,
    sourceIp: a.data?.srcip ?? null,
    account: /^user\d+$/.test(a.data?.srcuser ?? '')
      ? a.data.srcuser : null,
    level: Number(a.rule?.level ?? 0),
    description: '[REDACTED]'
  }));
}
