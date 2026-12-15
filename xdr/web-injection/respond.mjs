import { appendFile } from 'node:fs/promises';

const LOG_URL = new URL('../alerts.log', import.meta.url);
const TTL_MS = 300000;

export async function respond(alert, decision) {
  const now = Date.now();

  const entry = {
    timestamp: new Date(now).toISOString(),
    moduleKey: 'web-injection',
    alertId: alert.id,
    action: decision.action,
    confidence: decision.confidence,
    mode: 'simulation',
    enforced: false,
    expiresAt: decision.action === 'block'
      ? new Date(now + TTL_MS).toISOString()
      : null,
    status: 'recorded'
  };

  await appendFile(
    LOG_URL,
    JSON.stringify(entry) + '\n',
    'utf8'
  );

  return entry;
}
