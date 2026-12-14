import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'node:fs';
import { createLoginVerifier } from '../../src/verify-login.mjs';

import {
  createDeviceAuthenticationOptions,
  verifyDeviceAuthentication,
  saveDeviceChallenge,
  consumeDeviceChallenge,
  issueDeviceSession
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

  if (req.method !== 'POST') {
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
        error: 'Device authentication unavailable'
      });
    }

    const supabase = createClient(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false
      }
    });

    const { action, challengeId, response } = req.body || {};

    if (action === 'options') {
      const { data, error } = await supabase
        .from('device_approvals')
        .select('credential_id, status, approved_at')
        .eq('owner_id', identity.userId)
        .eq('status', 'approved');

      if (error) {
        return res.status(500).json({
          error: 'Device lookup failed'
        });
      }

      const options =
        await createDeviceAuthenticationOptions(data);

      if (!options) {
        return res.status(403).json({
          error: 'No approved device'
        });
      }

      const id = await saveDeviceChallenge(
        supabase,
        identity.userId,
        options.challenge,
        'authentication',
        authorization
      );

      return res.status(200).json({
        challengeId: id,
        options
      });
    }

    if (action === 'verify') {
      if (typeof challengeId !== 'string' ||
          typeof response?.id !== 'string') {
        return res.status(400).json({
          error: 'Invalid authentication request'
        });
      }

      const challenge = await consumeDeviceChallenge(
        supabase,
        identity.userId,
        challengeId,
        'authentication',
        authorization
      );

      if (!challenge) {
        return res.status(403).json({
          error: 'Invalid or expired challenge'
        });
      }

      const { data: device, error } = await supabase
        .from('device_approvals')
        .select('*')
        .eq('owner_id', identity.userId)
        .eq('credential_id', response.id)
        .eq('status', 'approved')
        .maybeSingle();

      if (error || !device) {
        return res.status(403).json({
          error: 'Device not approved'
        });
      }

      const info = await verifyDeviceAuthentication(
        response,
        challenge,
        device
      );

      if (!info) {
        return res.status(403).json({
          error: 'Device authentication failed'
        });
      }

      const updated = await supabase
        .from('device_approvals')
        .update({
          counter: info.newCounter,
          backed_up: info.credentialBackedUp
        })
        .eq('id', device.id)
        .eq('owner_id', identity.userId)
        .eq('status', 'approved')
        .eq('counter', device.counter)
        .select('*')
        .maybeSingle();

      if (updated.error || !updated.data) {
        return res.status(403).json({
          error: 'Device state changed'
        });
      }

      const session = await issueDeviceSession(
        supabase,
        identity.userId,
        updated.data,
        authorization
      );

      if (!session) {
        return res.status(403).json({
          error: 'Device session denied'
        });
      }

      return res.status(200).json({
        status: 'authenticated',
        ...session
      });
    }

    return res.status(400).json({
      error: 'Invalid action'
    });

  } catch {
    return res.status(500).json({
      error: 'Device authentication error'
    });
  }
}