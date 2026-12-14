import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'node:fs';
import { createLoginVerifier } from '../../src/verify-login.mjs';

import {
  isApprovedDevice,
  verifyDeviceSession
} from '../../src/device-auth.mjs';

const config = JSON.parse(
  readFileSync(
    new URL('../../aleph.config.json', import.meta.url),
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
        error: 'Invalid login'
      });
    }

    if (identity.kind !== 'student') {
      return res.status(403).json({
        error: 'Device status unavailable'
      });
    }

    const supabase = createClient(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false
      }
    });

    const { data, error } = await supabase
      .from('device_approvals')
      .select('status, approved_at')
      .eq('owner_id', identity.userId);

    if (error) {
      return res.status(500).json({
        error: 'Device lookup failed'
      });
    }

    const authenticated = await verifyDeviceSession(
      supabase,
      identity.userId,
      authorization,
      req.headers['x-device-proof']
    );

    const approved = data.some(isApprovedDevice);

    const pending = data.some(
      device => device.status === 'pending'
    );

    const revoked = data.some(
      device => device.status === 'revoked'
    );

    const status = authenticated
      ? 'authenticated'
      : approved
        ? 'authentication_required'
        : pending
          ? 'pending'
          : revoked
            ? 'revoked'
            : 'unregistered';

    return res.status(200).json({
      status,
      authenticated,
      approved,
      pending
    });

  } catch {
    return res.status(500).json({
      error: 'Device status error'
    });
  }
}