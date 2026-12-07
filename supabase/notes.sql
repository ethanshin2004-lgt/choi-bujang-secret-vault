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
GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE public.notes TO authenticated;

CREATE POLICY notes_select_own
ON public.notes
FOR SELECT
TO authenticated
USING (auth.uid() = owner_id);

CREATE POLICY notes_insert_own
ON public.notes
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = owner_id);

CREATE POLICY notes_update_own
ON public.notes
FOR UPDATE
TO authenticated
USING (auth.uid() = owner_id)
WITH CHECK (auth.uid() = owner_id);

CREATE POLICY notes_delete_own
ON public.notes
FOR DELETE
TO authenticated
USING (auth.uid() = owner_id);