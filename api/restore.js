import { requireDeviceApproval } from '../src/device-auth.mjs';

import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'node:fs';
import { createLoginVerifier } from '../src/verify-login.mjs';
import {
  verifyRestoreBackup,
  verifyRestoredNote,
  classifyRestoreState
} from '../src/restore-note.mjs';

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

  if (!req.headers.authorization) {
    return res.status(401).json({
      error: 'Login required'
    });
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');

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

    const identity = await verifyLogin(
      req.headers.authorization
    );

    if (!identity) {
      return res.status(401).json({
        error: 'Invalid or expired login token'
      });
    }

    const body = req.body;

    if (
      !body ||
      typeof body !== 'object' ||
      Array.isArray(body) ||
      Object.keys(body).length !== 1 ||
      typeof body.id !== 'string' ||
      Object.keys(req.query || {}).length !== 0
    ) {
      return res.status(400).json({
        error: 'Invalid restore request'
      });
    }

    const encoded = process.env.RESTORE_NOTE_BACKUP_B64;

    const raw = encoded
      ? Buffer.from(encoded, 'base64').toString('utf8')
      : null;

    const result = verifyRestoreBackup({
      raw,
      expectedHash: process.env.RESTORE_NOTE_SHA256,
      identity,
      requestedId: body.id
    });

    if (!result.ok) {
      return res.status(result.status).json({
        error: result.reason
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

       const backup = result.note;

    const { data: current, error: readError } = await supabase
      .from('notes')
      .select('id, owner_id, title, content')
      .eq('id', backup.id)
      .maybeSingle();

    if (readError) {
      return res.status(500).json({
        error: 'Restore lookup failed'
      });
    }

    const state = classifyRestoreState(current, backup);

    if (state === 'denied' || state === 'invalid_backup') {
      return res.status(403).json({
        error: 'Restore denied'
      });
    }

    if (state === 'unchanged') {
      return res.status(409).json({
        error: 'Note already matches backup'
      });
    }

    const operation = state === 'missing'
      ? supabase.from('notes').insert(backup)
      : supabase.from('notes')
          .update({
            title: backup.title,
            content: backup.content
          })
          .eq('id', backup.id)
          .eq('owner_id', backup.owner_id)
          .eq('title', current.title)
          .eq('content', current.content);

    const { data: restoredNote, error } = await operation
      .select('id, owner_id, title, content')
      .maybeSingle();

    if (error?.code === '23505') {
      return res.status(409).json({
        error: 'Restore conflict'
      });
    }

    if (error || !verifyRestoredNote(restoredNote, backup)) {
      return res.status(500).json({
        error: 'Restore verification failed'
      });
    }

    return res.status(state === 'missing' ? 201 : 200).json({
      id: backup.id,
      restored: true
    });

  } catch {
    return res.status(500).json({
      error: 'Internal server error'
    });
  }
}
