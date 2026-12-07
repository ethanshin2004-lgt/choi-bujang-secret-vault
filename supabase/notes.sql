CREATE TABLE public.notes (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id uuid NOT NULL,
    title text NOT NULL,
    content text NOT NULL
);

ALTER TABLE public.notes ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.notes FROM PUBLIC;
REVOKE ALL ON TABLE public.notes FROM anon;
REVOKE ALL ON TABLE public.notes FROM authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE public.notes TO service_role;
