
import { createHash } from 'node:crypto';

export const RESTORE_NOTE_ID =
  '730187f1-02a4-42ef-bb04-e3b91f87393b';

export const RESTORE_OWNER_ID =
  '7dfea2c4-6eac-4688-9e6a-4d789ff188bb';

export function sha256(content) {
  return createHash('sha256')
    .update(content)
    .digest('hex');
}

export function verifyRestoreBackup({
  raw,
  expectedHash,
  identity,
  requestedId
}) {
  // 인증 및 소유자 확인
  if (
    identity?.kind !== 'student' ||
    identity.userId !== RESTORE_OWNER_ID
  ) {
    return {
      ok: false,
      status: 403,
      reason: 'restore_owner_denied'
    };
  }

  // 지정된 메모만 복원 허용
  if (requestedId !== RESTORE_NOTE_ID) {
    return {
      ok: false,
      status: 404,
      reason: 'restore_note_not_found'
    };
  }

  // 백업 누락 확인
  if (
    typeof raw !== 'string' ||
    !raw ||
    typeof expectedHash !== 'string' ||
    !/^[a-f0-9]{64}$/u.test(expectedHash)
  ) {
    return {
      ok: false,
      status: 503,
      reason: 'restore_backup_missing'
    };
  }

  // 백업 무결성 검사
  if (sha256(raw) !== expectedHash) {
    return {
      ok: false,
      status: 409,
      reason: 'restore_hash_mismatch'
    };
  }

  let note;

  try {
    note = JSON.parse(raw);
  } catch {
    return {
      ok: false,
      status: 409,
      reason: 'restore_backup_invalid'
    };
  }

  // 백업 내부 데이터 재검증
  if (
    !note ||
    note.id !== RESTORE_NOTE_ID ||
    note.owner_id !== RESTORE_OWNER_ID ||
    note.owner_id !== identity.userId ||
    note.title !== 'B_TEST_NOTE' ||
    typeof note.content !== 'string' ||
    !note.content.trim() ||
    note.content.length > 10000
  ) {
    return {
      ok: false,
      status: 409,
      reason: 'restore_backup_invalid'
    };
  }

  return {
    ok: true,
    status: 200,
    note: {
      id: note.id,
      owner_id: note.owner_id,
      title: note.title,
      content: note.content
    }
  };
}
export function verifyRestoredNote(actual, backup) {
  if (
    !actual ||
    !backup ||
    typeof actual.content !== 'string' ||
    typeof backup.content !== 'string'
  ) {
    return false;
  }

  return (
    actual.id === backup.id &&
    actual.owner_id === backup.owner_id &&
    actual.title === backup.title &&
    sha256(actual.content) === sha256(backup.content)
  );
}
export function classifyRestoreState(actual, backup) {
  if (!backup) {
    return 'invalid_backup';
  }

  if (!actual) {
    return 'missing';
  }

  if (
    actual.id !== backup.id ||
    actual.owner_id !== backup.owner_id
  ) {
    return 'denied';
  }

  if (verifyRestoredNote(actual, backup)) {
    return 'unchanged';
  }

  return 'modified';
}