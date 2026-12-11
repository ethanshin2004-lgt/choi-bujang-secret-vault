const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu;

export function isInstructor(
  identity,
  allowedIds = process.env.INSTRUCTOR_USER_IDS || ''
) {
  if (
    !identity ||
    identity.kind !== 'student' ||
    typeof identity.userId !== 'string' ||
    !UUID.test(identity.userId)
  ) {
    return false;
  }

  const ids = new Set(
    allowedIds
      .split(',')
      .map(id => id.trim().toLowerCase())
      .filter(id => UUID.test(id))
  );

  return ids.has(identity.userId.toLowerCase());
}
