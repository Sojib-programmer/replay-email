ALTER TABLE public.emails ADD COLUMN provider_id text, ADD COLUMN error text;
ALTER TABLE public.webhooks ALTER COLUMN events SET DEFAULT ARRAY['email.queued','email.sent','email.failed']::text[];