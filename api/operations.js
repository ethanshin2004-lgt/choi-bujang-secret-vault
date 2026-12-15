import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'node:fs';
import { createLoginVerifier } from '../src/verify-login.mjs';
import { requireDeviceApproval } from '../src/device-auth.mjs';
import { createOperationsSummary } from '../src/operations.mjs';

const config = JSON.parse(
  readFileSync(
    new URL('../aleph.config.json', import.meta.url),
    'utf8'
  )
);

let verifyLogin;

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  const authorization = req.headers.authorization;

  if (!authorization) {
    return res.status(401).json({
      error: 'Login required'
    });
  }

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');

    return res.status(405).json({
      error: 'Method not allowed'
    });
  }

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;

  if (!url || !key) {
    return res.status(500).json({
      error: 'Server configuration error'
    });
  }

  try {
    if (!verifyLogin) {
      verifyLogin = createLoginVerifier({
        config,
        supabaseSecretKey: key
      });
    }

    const identity = await verifyLogin(authorization);

    if (!identity) {
      return res.status(401).json({
        error: 'Invalid or expired login token'
      });
    }

    if (identity.kind !== 'student') {
      return res.status(403).json({
        error: 'Access denied'
      });
    }

    const supabase = createClient(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false
      }
    });

    if (!(await requireDeviceApproval(
      supabase, identity, req, res
    ))) {
      return;
    }

    return res.status(200).json(
      createOperationsSummary()
    );

  } catch {
    return res.status(500).json({
      error: 'Operations summary unavailable'
    });
  }
}
