import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { createLoginVerifier } from '../../src/verify-login.mjs';

import {
  createDeviceRegistrationOptions,
  verifyDeviceRegistration,
  saveDeviceChallenge,
  consumeDeviceChallenge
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
        error: 'Device registration unavailable'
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
      const options = await createDeviceRegistrationOptions(
        identity.userId
      );

      const id = await saveDeviceChallenge(
        supabase,
        identity.userId,
        options.challenge,
        'registration',
        authorization
      );

      return res.status(200).json({
        challengeId: id,
        options
      });
    }

    if (action === 'verify') {
      if (typeof challengeId !== 'string' || !response) {
        return res.status(400).json({
          error: 'Invalid registration request'
        });
      }

      const challenge = await consumeDeviceChallenge(
        supabase,
        identity.userId,
        challengeId,
        'registration',
        authorization
      );

      if (!challenge) {
        return res.status(403).json({
          error: 'Invalid or expired challenge'
        });
      }

      const info = await verifyDeviceRegistration(
        response,
        challenge
      );

      if (!info) {
        return res.status(403).json({
          error: 'Device verification failed'
        });
      }

      const { credential } = info;

      const { error } = await supabase
        .from('device_approvals')
        .insert({
          id: randomUUID(),
          owner_id: identity.userId,
          credential_id: credential.id,
          public_key: Buffer.from(
            credential.publicKey
          ).toString('base64url'),
          counter: credential.counter,
          device_type: info.credentialDeviceType,
          backed_up: info.credentialBackedUp,
          status: 'pending'
        });

      if (error) {
        if (error.code === '23505') {
          return res.status(409).json({
            error: 'Credential already registered'
          });
        }

        return res.status(500).json({
          error: 'Device registration failed'
        });
      }

      return res.status(201).json({
        status: 'pending',
        message: 'Administrator approval required'
      });
    }

    return res.status(400).json({
      error: 'Invalid action'
    });

  } catch {
    return res.status(500).json({
      error: 'Device registration error'
    });
  }
}