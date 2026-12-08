CREATE TABLE public.domains (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  name text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  verification_token text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  verified_at timestamptz,
  UNIQUE (user_id, name)
);
CREATE INDEX domains_user_id_idx ON public.domains (user_id);
GRANT SELECT, DELETE ON public.domains TO authenticated;
GRANT ALL ON public.domains TO service_role;
ALTER TABLE public.domains ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners can view their domains" ON public.domains FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Owners can delete their domains" ON public.domains FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE TABLE public.webhooks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  url text NOT NULL,
  secret text NOT NULL,
  events text[] NOT NULL DEFAULT ARRAY['email.queued']::text[],
  last_delivery_status integer,
  last_delivery_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX webhooks_user_id_idx ON public.webhooks (user_id);
GRANT SELECT, DELETE ON public.webhooks TO authenticated;
GRANT ALL ON public.webhooks TO service_role;
ALTER TABLE public.webhooks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners can view their webhooks" ON public.webhooks FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Owners can delete their webhooks" ON public.webhooks FOR DELETE TO authenticated USING (auth.uid() = user_id);