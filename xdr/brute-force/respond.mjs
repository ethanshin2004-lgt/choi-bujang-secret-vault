import { appendFile } from 'node:fs/promises';

const logUrl = new URL('../alerts.log', import.meta.url);

export async function respond(decision) {
  if (!decision || typeof decision !== 'object') {
    throw new Error('Invalid decision');
  }

  if (!['block', 'alert', 'record'].includes(decision.action)) {
    throw new Error('Invalid action');
  }

  const entry = {
    timestamp: new Date().toISOString(),
    moduleKey: 'brute-force',
    action: decision.action,
    alertId: decision.alertId ?? null,
    confidence: decision.confidence ?? null,
    mode: 'simulation',
    enforced: false,
    expiresAt: decision.action === 'block'
      ? new Date(Date.now() + 300000).toISOString()
      : null,
    status: 'recorded'
  };

  await appendFile(
    logUrl,
    JSON.stringify(entry) + '\n',
    'utf8'
  );

  return entry;
}
