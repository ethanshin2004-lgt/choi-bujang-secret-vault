BEGIN;

CREATE TABLE IF NOT EXISTS public.device_approvals (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id uuid NOT NULL,
    credential_id text UNIQUE NOT NULL,
    public_key text NOT NULL,
    status text NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'approved', 'revoked')),
    created_at timestamptz NOT NULL DEFAULT now(),
    approved_at timestamptz,
    counter bigint NOT NULL DEFAULT 0,
    device_type text,
    backed_up boolean NOT NULL DEFAULT false
);

CREATE TABLE IF NOT EXISTS public.device_challenges (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id uuid NOT NULL,
    challenge text UNIQUE NOT NULL,
    purpose text NOT NULL
        CHECK (purpose IN ('registration', 'authentication')),
    created_at timestamptz NOT NULL DEFAULT now(),
    expires_at timestamptz NOT NULL
        DEFAULT (now() + interval '5 minutes'),
    consumed_at timestamptz,
    session_hash text
);

CREATE TABLE IF NOT EXISTS public.device_sessions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id uuid NOT NULL,
    device_id uuid NOT NULL
        REFERENCES public.device_approvals(id)
        ON DELETE CASCADE,
    session_hash text NOT NULL,
    proof_hash text NOT NULL UNIQUE,
    created_at timestamptz NOT NULL DEFAULT now(),
    expires_at timestamptz NOT NULL,
    revoked_at timestamptz
);

ALTER TABLE public.device_approvals
    ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.device_challenges
    ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.device_sessions
    ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE
    public.device_approvals,
    public.device_challenges,
    public.device_sessions
FROM PUBLIC, anon, authenticated, service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
    public.device_approvals,
    public.device_challenges,
    public.device_sessions
TO service_role;

COMMIT;