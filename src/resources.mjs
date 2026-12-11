export const RESOURCE_IDS = Object.freeze({
  NOTES: 'notes',
  NOTE: 'note',
  CLASS_NOTICE: 'class_notice',
  INSTRUCTOR_MATERIAL: 'instructor_material',
  UNKNOWN: 'unknown'
});

export function classifyResource(path) {
  if (typeof path !== 'string') {
    return RESOURCE_IDS.UNKNOWN;
  }

  const normalized = path.startsWith('/api/')
    ? path.slice(4)
    : path;

  if (normalized === '/notes') {
    return RESOURCE_IDS.NOTES;
  }

  const note = /^\/notes\/([^/]+)$/u.exec(normalized);

  if (note) {
    const id = note[1];

    if (
      /[\s?#%\\]/u.test(id) ||
      ['.', '..', 'export', 'import', 'search', 'all']
        .includes(id.toLowerCase())
    ) {
      return RESOURCE_IDS.UNKNOWN;
    }

    return RESOURCE_IDS.NOTE;
  }

  if (normalized === '/notices') {
    return RESOURCE_IDS.CLASS_NOTICE;
  }

  if (
    normalized === '/instructor/materials' ||
    normalized.startsWith('/instructor/materials/')
  ) {
    return RESOURCE_IDS.INSTRUCTOR_MATERIAL;
  }

  return RESOURCE_IDS.UNKNOWN;
}

export function isResourceAllowed(request) {
  const { service, method, path, route } = request;

  if (typeof path !== 'string') {
    return false;
  }

  if (request.queryLength !== 0) {
    return false;
  }

  const resource = classifyResource(path);
  const prefix = path.startsWith('/api/') ? '/api' : '';

  if (
    resource === RESOURCE_IDS.NOTE &&
    service === 'notes' &&
    ['GET', 'PUT', 'DELETE'].includes(method)
  ) {
    return route === `${method} ${prefix}/notes/:id`;
  }

  if (
    resource === RESOURCE_IDS.CLASS_NOTICE &&
    service === 'notices' &&
    method === 'GET'
  ) {
    return route === `GET ${prefix}/notices`;
  }

  return false;
}
