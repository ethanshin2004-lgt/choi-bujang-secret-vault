import status from '../../src/device/status.mjs';
import authenticate from '../../src/device/authenticate.mjs';
import register from '../../src/device/register.mjs';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  const pathname = new URL(
    req.url,
    'https://localhost'
  ).pathname;

  switch (pathname) {
    case '/api/device/status':
      return status(req, res);

    case '/api/device/authenticate':
      return authenticate(req, res);

    case '/api/device/register':
      return register(req, res);

    default:
      return res.status(404).json({
        error: 'Not found'
      });
  }
}
