import { createClient } from '@supabase/supabase-js';

async function diagnosticFetch(input, init) {
  console.info('[AUTH_RUNTIME]', {
    node: process.version
  });

  try {
    const response = await fetch(input, init);

    console.info('[AUTH_FETCH_RESULT]', {
      status: response.status,
      ok: response.ok
    });

    return response;

  } catch (error) {
    console.error('[AUTH_FETCH_ERROR]', {
      name: error?.name || null,
      code: error?.code || null,
      causeName: error?.cause?.name || null,
      causeCode: error?.cause?.code || null
    });

    throw error;
  }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({
      error: 'Method not allowed'
    });
  }

  const { email, password } = req.body || {};

  if (typeof email !== 'string' ||
      typeof password !== 'string' ||
      !email || !password) {
    return res.status(400).json({
      error: '이메일과 비밀번호가 필요합니다.'
    });
  }

  try {
    const supabase = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_PUBLISHABLE_KEY,
      {
        global: {
          fetch: diagnosticFetch
        },
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false
        }
      }
    );

    const { data, error } =
      await supabase.auth.signInWithPassword({
        email,
        password
      });

    if (error || !data.session) {
      console.error('[AUTH_FAILURE]', {
        code: error?.code || 'NO_SESSION',
        status: error?.status ?? null,
        name: error?.name || null
      });

      return res.status(401).json({
        error: '로그인 실패'
      });
    }

    return res.status(200).json({
      access_token: data.session.access_token,
      expires_at: data.session.expires_at
    });

  } catch (error) {
    console.error('[AUTH_HANDLER_ERROR]', {
      name: error?.name || null,
      code: error?.code || null
    });

    return res.status(500).json({
      error: '서버 인증 오류'
    });
  }
}