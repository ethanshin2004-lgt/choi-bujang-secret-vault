import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RULE_IDS } from '../src/decider.mjs';
import { createOperationsSummary } from '../src/operations.mjs';

test('Operations summary schema is valid', () => {
  const result = createOperationsSummary();

  assert.equal(result.schema, 'supernova.operations.v1');
  assert.ok(Number.isFinite(Date.parse(result.generatedAt)));
});

test('Policy count matches actual decider rules', () => {
  const result = createOperationsSummary();

  assert.equal(result.policy.ruleCount, RULE_IDS.length);
  assert.deepEqual(result.policy.ruleIds, [...RULE_IDS]);
});

test('Unverified detection is not reported as success', () => {
  const result = createOperationsSummary();

  assert.equal(result.detection.eventCount, null);
  assert.equal(result.detection.status, 'unverified');
});

test('Unverified revocation is not reported as completed', () => {
  const result = createOperationsSummary();

  assert.equal(result.revocation.proposedCount, null);
  assert.equal(result.revocation.completedCount, null);
  assert.equal(result.revocation.status, 'unverified');
});

test('Unverified recovery is not reported as restored', () => {
  const result = createOperationsSummary();

  assert.equal(result.recovery.version, null);
  assert.equal(result.recovery.verifiedAt, null);
  assert.equal(result.recovery.status, 'unverified');
});

test('Official defense results are not fabricated', () => {
  const result = createOperationsSummary();

  assert.equal(result.officialDefense.total, 41);
  assert.equal(result.officialDefense.passed, null);
  assert.equal(result.officialDefense.failed, null);
  assert.equal(result.officialDefense.unverified, 41);
});

test('Operations summary does not expose sensitive fields', () => {
  const result = JSON.stringify(createOperationsSummary());

  assert.doesNotMatch(
    result,
    /password|access_token|refresh_token|secret_key|authorization/i
  );
});
