import assert from 'node:assert/strict';
import notices from '../api/notices.js';
import materials from '../api/instructor/materials.js';

const checks = [
  ['Notice GET', notices, 'GET'],
  ['Notice POST', notices, 'POST'],
  ['Notice PUT', notices, 'PUT'],
  ['Notice PATCH', notices, 'PATCH'],
  ['Notice DELETE', notices, 'DELETE'],
  ['Instructor GET', materials, 'GET'],
  ['Instructor POST', materials, 'POST']
];

for (const [name, handler, method] of checks) {
  let statusCode;
  let body;

  const req = {
    method,
    headers: {},
    query: {},
    body: {}
  };

  const res = {
    setHeader() {},
    status(code) {
      statusCode = code;
      return this;
    },
    json(value) {
      body = value;
      return this;
    }
  };

  await handler(req, res);

  assert.equal(statusCode, 401, name);
  assert.equal(body.error, 'Login required');

  console.log('PASS:', name, '=>', statusCode);
}

console.log('TOTAL: 7/7 PASS');
