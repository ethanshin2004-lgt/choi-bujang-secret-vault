import { appendFile } from 'node:fs/promises';

export async function respond(alert, decision) {
  if (!['block', 'alert', 'record'].includes(decision?.action)) {
    throw new Error('Invalid decision');
  }

  const now = Date.now();

  const entry = {
    timestamp: new Date(now).toISOString(),
    moduleKey: 'exfiltration',
    alertId: alert.id,
    action: decision.action,
    confidence: decision.confidence,
    mode: 'simulation',
    enforced: false,
    expiresAt: decision.action === 'block'
      ? new Date(now + 300000).toISOString()
      : null,
    status: 'recorded'
  };

  await appendFile(
    new URL('../alerts.log', import.meta.url),
    JSON.stringify(entry) + '\n',
    'utf8'
  );

  return entry;
}
