import assert from 'node:assert/strict';
import { isInstructor } from '../src/instructor-access.mjs';

const instructor = '11111111-1111-4111-8111-111111111111';
const student = '22222222-2222-4222-8222-222222222222';

const checks = [
  ['Registered instructor',
    { kind: 'student', userId: instructor }, instructor, true],

  ['Normal student',
    { kind: 'student', userId: student }, instructor, false],

  ['Judge identity',
    { kind: 'judge', userId: instructor }, instructor, false],

  ['Unverified identity',
    null, instructor, false],

  ['Empty allowlist',
    { kind: 'student', userId: instructor }, '', false],

  ['Forged role',
    { kind: 'student', userId: student, role: 'instructor' },
    instructor, false],

  ['Invalid user ID',
    { kind: 'student', userId: 'admin' }, 'admin', false]
];

for (const [name, identity, ids, expected] of checks) {
  assert.equal(isInstructor(identity, ids), expected, name);
  console.log('PASS:', name);
}

console.log('TOTAL: 7/7 PASS');
