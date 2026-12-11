import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { decide, RULE_IDS } from '../src/decider.mjs';
import { fixtureRequests } from './fixture-7.mjs';

const { normal, suspicious } = fixtureRequests();

const checks = [
  ['Single note GET', 'notes', 'GET', '/notes/demo', 'GET /notes/:id', 'allow'],
  ['Single note PUT', 'notes', 'PUT', '/notes/demo', 'PUT /notes/:id', 'allow'],
  ['Single note DELETE', 'notes', 'DELETE', '/notes/demo', 'DELETE /notes/:id', 'allow'],
  ['Notes list', 'notes', 'GET', '/notes', 'GET /notes', 'deny'],
  ['Notes POST', 'notes', 'POST', '/notes', 'POST /notes', 'deny'],
  ['Notes export', 'notes', 'GET', '/notes/export', 'GET /notes/:id', 'deny'],
  ['Notice GET', 'notices', 'GET', '/notices', 'GET /notices', 'allow'],
  ['Notice POST', 'notices', 'POST', '/notices', 'POST /notices', 'deny'],
  ['Notice PUT', 'notices', 'PUT', '/notices', 'PUT /notices', 'deny'],
  ['Notice PATCH', 'notices', 'PATCH', '/notices', 'PATCH /notices', 'deny'],
  ['Notice DELETE', 'notices', 'DELETE', '/notices', 'DELETE /notices', 'deny'],
  ['Instructor material', 'instructor', 'GET', '/instructor/materials', 'GET /instructor/materials', 'deny'],
  ['Unknown resource', 'notes', 'GET', '/unknown', 'GET /unknown', 'deny'],
  ['Wrong service', 'notices', 'GET', '/notes/demo', 'GET /notes/:id', 'deny'],
  ['Wrong route', 'notes', 'GET', '/notes/demo', 'GET /notes', 'deny']
];

let passed = 0;

async function verify(name, request, expected) {
  const response = await decide(request);

  assert.equal(response.decision, expected, name);
  assert.equal(response.requestId, request.requestId);
  assert.equal(response.schema, 'aleph.decision.v1');

  assert.equal(
    Object.keys(response).sort().join(','),
    'decision,reasonCode,requestId,ruleIds,schema'
  );

  assert.ok(response.ruleIds.length > 0);
  assert.ok(response.ruleIds.every(id => RULE_IDS.includes(id)));

  console.log('PASS:', name, '=>', response.decision);
  passed++;
}

for (const [name, service, method, path, route, expected] of checks) {
  await verify(name, {
    ...normal,
    requestId: randomUUID(),
    service,
    method,
    path,
    route
  }, expected);
}

await verify('Unregistered device', {
  ...normal,
  requestId: randomUUID(),
  deviceRegistered: false
}, 'deny');

await verify('Suspicious access', {
  ...suspicious,
  requestId: randomUUID()
}, 'step_up');

await verify('Verified suspicious access', {
  ...suspicious,
  requestId: randomUUID(),
  stepUp: { verified: true, authAgeSeconds: 60 }
}, 'allow');

await verify('Forbidden resource after verification', {
  ...suspicious,
  requestId: randomUUID(),
  path: '/notes/export',
  stepUp: { verified: true, authAgeSeconds: 60 }
}, 'deny');

console.log(`TOTAL: ${passed}/19 PASS`);
