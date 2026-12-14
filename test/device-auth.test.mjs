import test from 'node:test';
import assert from 'node:assert/strict';

import {
  requireDeviceApproval
} from '../src/device-auth.mjs';

function mockResponse() {
  return {
    statusCode: null,
    body: null,

    status(code) {
      this.statusCode = code;
      return this;
    },

    json(body) {
      this.body = body;
      return this;
    }
  };
}

test('Anonymous request returns 401', async () => {
  const res = mockResponse();

  const allowed = await requireDeviceApproval(
    null,
    null,
    { headers: {} },
    res
  );

  assert.equal(allowed, false);
  assert.equal(res.statusCode, 401);
});

test('Missing device proof returns 403', async () => {
  const res = mockResponse();

  const allowed = await requireDeviceApproval(
    null,
    { userId: 'test-user' },
    {
      headers: {
        authorization: 'Bearer synthetic-test-token'
      }
    },
    res
  );

  assert.equal(allowed, false);
  assert.equal(res.statusCode, 403);
  assert.equal(
    res.body.reasonCode,
    'device_not_registered'
  );
});

test('Invalid device proof returns 403', async () => {
  const res = mockResponse();

  const allowed = await requireDeviceApproval(
    null,
    { userId: 'test-user' },
    {
      headers: {
        authorization: 'Bearer synthetic-test-token',
        'x-device-proof': 'invalid-proof'
      }
    },
    res
  );

  assert.equal(allowed, false);
  assert.equal(res.statusCode, 403);
});