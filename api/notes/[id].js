import { requireDeviceApproval } from '../../src/device-auth.mjs';
import { createClient } from '@supabase/supabase-js';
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

    const { id } = req.query;

    if (
      typeof id !== 'string' ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
    ) {
      return res.status(400).json({
        error: 'Invalid note ID'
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

    // 개별 메모 조회
    if (req.method === 'GET') {
      const { data, error } = await supabase
        .from('notes')
        .select('id, title, content')
        .eq('id', id)
        .eq('owner_id', identity.userId)
        .maybeSingle();

      if (error) {
        return res.status(500).json({
          error: 'Failed to load note'
        });
      }

      if (!data) {
        return res.status(404).json({
          error: 'Note not found'
        });
      }

      return res.status(200).json({
        id: data.id,
        title: data.title,
        body: data.content
      });
    }

    // 메모 수정
    if (req.method === 'PUT') {
        if (
  Object.hasOwn(req.body || {}, 'owner_id') ||
  Object.hasOwn(req.query || {}, 'owner_id')
) {
  return res.status(403).json({
    error: 'Owner modification is not allowed'
  });
}
      const { title, body } = req.body || {};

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

      const { data, error } = await supabase
        .from('notes')
        .update({
          title: title.trim(),
          content: body
        })
        .eq('id', id)
        .eq('owner_id', identity.userId)
        .select('id')
        .maybeSingle();

      if (error) {
        return res.status(500).json({
          error: 'Failed to update note'
        });
      }

      if (!data) {
        return res.status(404).json({
          error: 'Note not found'
        });
      }

      return res.status(200).json({
        id: data.id
      });
    }

    // 메모 삭제
    if (req.method === 'DELETE') {
      const { data, error } = await supabase
        .from('notes')
        .delete()
        .eq('id', id)
        .eq('owner_id', identity.userId)
        .select('id')
        .maybeSingle();

      if (error) {
        return res.status(500).json({
          error: 'Failed to delete note'
        });
      }

      if (!data) {
        return res.status(404).json({
          error: 'Note not found'
        });
      }

      return res.status(200).json({
        id: data.id,
        deleted: true
      });
    }

    res.setHeader('Allow', 'GET, PUT, DELETE');

    return res.status(405).json({
      error: 'Method not allowed'
    });

  } catch {
    return res.status(500).json({
      error: 'Internal server error'
    });
  }
}