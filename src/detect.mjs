
function normalizeEvents(events) {
  if (!Array.isArray(events)) {
    throw new TypeError('invalid_detection_events');
  }

  const normalized = [];

  for (const event of events) {
    const at = event?.at;
    const method = event?.method;
    const sub = event?.identity?.sub;

    if (
      typeof at !== 'string' ||
      typeof method !== 'string' ||
      typeof sub !== 'string' ||
      sub.trim().length === 0
    ) {
      continue;
    }

    const timestamp = Date.parse(at);

    if (!Number.isFinite(timestamp)) {
      continue;
    }

    normalized.push({
      at: timestamp,
      method,
      sub
    });
  }

  return normalized;
}


export function detect(events) {
  const normalized = normalizeEvents(events);

  const WINDOW_MS = 10 * 60 * 1000;
  const LIMIT = 120;

  const readsBySubject = new Map();

  for (const event of normalized) {
    if (event.method !== 'GET') {
      continue;
    }

    if (!readsBySubject.has(event.sub)) {
      readsBySubject.set(event.sub, []);
    }

    readsBySubject.get(event.sub).push(event.at);
  }

  for (const [subject, timestamps] of readsBySubject) {
    timestamps.sort((a, b) => a - b);

    let left = 0;

    for (let right = 0; right < timestamps.length; right++) {
      while (
        timestamps[right] - timestamps[left] > WINDOW_MS
      ) {
        left++;
      }

      const count = right - left + 1;

      if (count > LIMIT) {
        return {
          action: 'propose_revocation',
          reasonCode: 'burst_read',
          subject
        };
      }
    }
  }

  return { action: 'observe' };
}
