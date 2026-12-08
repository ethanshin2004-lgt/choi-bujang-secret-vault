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