import { requireDeviceApproval } from '../src/device-auth.mjs';
import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { createLoginVerifier } from '../src/verify-login.mjs';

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

    // 메모 목록 조회
    if (req.method === 'GET') {
      const { data, error } = await supabase
        .from('notes')
        .select('id, title, content')
        .eq('owner_id', identity.userId)
        .order('id');

      if (error) {
        return res.status(500).json({
          error: 'Failed to load notes'
        });
      }

      return res.status(200).json({
        sampleMarker: config.sampleMarker,
        notes: data
      });
    }

    // 메모 생성
    if (req.method === 'POST') {
      if (
  Object.hasOwn(req.body || {}, 'owner_id') ||
  Object.hasOwn(req.query || {}, 'owner_id')
) {
  return res.status(403).json({
    error: 'Owner assignment is not allowed'
  });
}
      const { id, title, body } = req.body || {};

      if (
        typeof title !== 'string' ||
        typeof body !== 'string' ||
        !title.trim() ||
        !body.trim() ||
        title.length > 200 ||
        body.length > 10000
      ) {
        return res.status(400).json({
          error: 'Invalid note'
        });
      }

      const noteId = id ?? randomUUID();

      if (
        typeof noteId !== 'string' ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(noteId)
      ) {
        return res.status(400).json({
          error: 'Invalid note ID'
        });
      }

      const { error } = await supabase
        .from('notes')
        .insert({
          id: noteId,
          owner_id: identity.userId,
          title: title.trim(),
          content: body
        });

      if (error) {
        return res.status(500).json({
          error: 'Failed to create note'
        });
      }

      return res.status(201).json({
        id: noteId
      });
    }

    res.setHeader('Allow', 'GET, POST');

    return res.status(405).json({
      error: 'Method not allowed'
    });

  } catch {
    return res.status(500).json({
      error: 'Internal server error'
    });
  }
}