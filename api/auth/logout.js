import { hashDeviceSession } from '../../src/device-auth.mjs';
import { createClient } from '@supabase/supabase-js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({
      error: 'Method not allowed'
    });
  }

  const authorization = req.headers.authorization || '';

  if (!authorization.startsWith('Bearer ')) {
    return res.status(401).json({
      error: 'Unauthorized'
    });
  }

  const token = authorization.slice(7);

  try {
    const supabase = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SECRET_KEY,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false
        }
      }
    );

    const { data: userData, error: userError } =
      await supabase.auth.getUser(token);

    if (userError || !userData?.user?.id) {
      return res.status(401).json({
        error: 'Unauthorized'
      });
    }

    const { error: revokeError } = await supabase
      .from('device_sessions')
      .update({
        revoked_at: new Date().toISOString()
      })
      .eq('owner_id', userData.user.id)
      .eq('session_hash', await hashDeviceSession(authorization))
      .is('revoked_at', null);

    if (revokeError) {
      return res.status(500).json({
        error: 'Device session revocation failed'
      });
    }

    const { error } = await supabase.auth.admin.signOut(
      token,
      'local'
    );

    if (error) {
      return res.status(401).json({
        error: '로그아웃 실패'
      });
    }

    return res.status(200).json({
      success: true
    });

  } catch {
    return res.status(500).json({
      error: '서버 오류'
    });
  }
}