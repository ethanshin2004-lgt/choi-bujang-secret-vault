import { createClient } from '@supabase/supabase-js';
import { requireDeviceApproval } from '../../src/device-auth.mjs';
import { isInstructor } from '../../src/instructor-access.mjs';
import { readFileSync } from 'node:fs';
import { createLoginVerifier } from '../../src/verify-login.mjs';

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

  if (!req.headers.authorization) {
    return res.status(401).json({
      error: 'Login required'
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

    const identity = await verifyLogin(
      req.headers.authorization
    );

    if (!identity) {
      return res.status(401).json({
        error: 'Invalid or expired login token'
      });
    }

    if (!isInstructor(identity)) {
      return res.status(403).json({
        error: 'Instructor access required'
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

    if (req.method !== 'GET') {
      res.setHeader('Allow', 'GET');

      return res.status(405).json({
        error: 'Method not allowed'
      });
    }

    return res.status(200).json({
      materials: [
        {
          id: 'instructor-001',
          title: 'Instructor test material',
          content: 'Step 8 restricted resource fixture'
        }
      ]
    });

  } catch {
    return res.status(500).json({
      error: 'Internal server error'
    });
  }
}
