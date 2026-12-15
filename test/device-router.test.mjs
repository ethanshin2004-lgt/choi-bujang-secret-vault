import assert from 'node:assert/strict';
import { test } from 'node:test';
import handler from '../api/device/[action].js';

async function request(url, method = 'GET') {
  let status;
  let body;
  const headers = new Map();

  await handler(
    { url, method, headers: {} },
    {
      setHeader(key, value) {
        headers.set(key.toLowerCase(), value);
      },
      status(code) {
        status = code;
        return this;
      },
      json(value) {
        body = value;
        return this;
      }
    }
  );

  return { status, body, headers };
}

for (const [action, method] of [
  ['status', 'GET'],
  ['authenticate', 'POST'],
  ['register', 'POST']
]) {
  test(`${action}: anonymous request denied`, async () => {
    const result = await request(
      `/api/device/${action}`, method
    );

    assert.equal(result.status, 401);
    assert.equal(result.headers.get('cache-control'), 'no-store');
    assert.equal(
      result.headers.get('x-content-type-options'),
      'nosniff'
    );
  });
}

test('Unknown device route returns 404', async () => {
  const result = await request('/api/device/unknown');
  assert.equal(result.status, 404);
});

test('Query string does not change route selection', async () => {
  const result = await request('/api/device/status?check=1');
  assert.equal(result.status, 401);
});
