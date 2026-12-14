import test from 'node:test';
import assert from 'node:assert/strict';

import {
  RESTORE_NOTE_ID,
  RESTORE_OWNER_ID,
  sha256,
  verifyRestoreBackup,
  verifyRestoredNote,
  classifyRestoreState
} from '../src/restore-note.mjs';

const note = {
  id: RESTORE_NOTE_ID,
  owner_id: RESTORE_OWNER_ID,
  title: 'B_TEST_NOTE',
  content: 'Synthetic restore test'
};

const raw = JSON.stringify(note);

const valid = {
  raw,
  expectedHash: sha256(raw),
  identity: {
    kind: 'student',
    userId: RESTORE_OWNER_ID
  },
  requestedId: RESTORE_NOTE_ID
};

test('Valid backup accepted', () => {
  const result = verifyRestoreBackup(valid);
  assert.equal(result.ok, true);
  assert.deepEqual(result.note, note);
});

test('Missing identity denied', () => {
  const result = verifyRestoreBackup({
    ...valid,
    identity: null
  });
  assert.equal(result.status, 403);
});

test('Wrong owner denied', () => {
  const result = verifyRestoreBackup({
    ...valid,
    identity: {
      kind: 'student',
      userId: 'another-test-user'
    }
  });
  assert.equal(result.status, 403);
});

test('Wrong note ID denied', () => {
  const result = verifyRestoreBackup({
    ...valid,
    requestedId: 'invalid-note-id'
  });
  assert.equal(result.status, 404);
});

test('Missing backup denied', () => {
  const result = verifyRestoreBackup({
    ...valid,
    raw: null
  });
  assert.equal(result.status, 503);
});

test('Hash mismatch denied', () => {
  const result = verifyRestoreBackup({
    ...valid,
    expectedHash: '0'.repeat(64)
  });
  assert.equal(result.status, 409);
});

test('Invalid JSON denied', () => {
  const invalid = 'invalid-json';
  const result = verifyRestoreBackup({
    ...valid,
    raw: invalid,
    expectedHash: sha256(invalid)
  });
  assert.equal(result.status, 409);
});

test('Empty content denied', () => {
  const invalid = JSON.stringify({
    ...note,
    content: ''
  });
  const result = verifyRestoreBackup({
    ...valid,
    raw: invalid,
    expectedHash: sha256(invalid)
  });
  assert.equal(result.status, 409);
});
test('Restored note matches backup', () => {
  assert.equal(verifyRestoredNote(note, note), true);
});

test('Restored ID mismatch denied', () => {
  assert.equal(verifyRestoredNote({
    ...note,
    id: 'wrong-id'
  }, note), false);
});

test('Restored owner mismatch denied', () => {
  assert.equal(verifyRestoredNote({
    ...note,
    owner_id: 'wrong-owner'
  }, note), false);
});

test('Restored content hash mismatch denied', () => {
  assert.equal(verifyRestoredNote({
    ...note,
    content: 'Changed synthetic content'
  }, note), false);
});

test('Restored title mismatch denied', () => {
  assert.equal(verifyRestoredNote({
    ...note,
    title: 'Changed title'
  }, note), false);
});

test('Missing restored note denied', () => {
  assert.equal(verifyRestoredNote(null, note), false);
});
test('Restore state: missing', () => {
  assert.equal(classifyRestoreState(null, note), 'missing');
});

test('Restore state: unchanged', () => {
  assert.equal(classifyRestoreState(note, note), 'unchanged');
});

test('Restore state: modified', () => {
  assert.equal(classifyRestoreState({
    ...note,
    content: 'Modified synthetic content'
  }, note), 'modified');
});

test('Restore state: wrong owner denied', () => {
  assert.equal(classifyRestoreState({
    ...note,
    owner_id: 'wrong-owner'
  }, note), 'denied');
});

test('Restore state: invalid backup', () => {
  assert.equal(classifyRestoreState(note, null), 'invalid_backup');
});