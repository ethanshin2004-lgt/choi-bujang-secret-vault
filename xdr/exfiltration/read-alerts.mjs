import { readFile } from 'node:fs/promises';

function safeText(value) {
  const text = String(value ?? '');

  if (/password|passwd|secret|token|bearer|private.key|api.key|비밀번호/i.test(text)) {
    return '[REDACTED]';
  }

  return text;
}

export async function readAlerts() {
  const fixture = JSON.parse(
    await readFile(
      new URL('../fixtures/exfiltration.json', import.meta.url),
      'utf8'
    )
  );

  return fixture.alerts.map(alert => ({
    timestamp: safeText(alert.timestamp),
    sourceIp: safeText(alert.data?.srcip),
    account: safeText(alert.data?.srcuser),
    level: Number(alert.rule?.level ?? 0),
    description: safeText(alert.rule?.description)
  }));
}
