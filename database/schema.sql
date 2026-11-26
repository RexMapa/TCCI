-- Run this entire file once in the Neon SQL Editor before accepting inquiries.
-- Safe to re-run: no existing inquiries are deleted.
BEGIN;
CREATE TABLE IF NOT EXISTS public.inquiries (
  id uuid PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  first_name varchar(120) NOT NULL,
  email_address varchar(254) NOT NULL,
  phone_number varchar(40) NOT NULL DEFAULT '',
  destination varchar(100) NOT NULL DEFAULT '',
  client_nationality varchar(100) NOT NULL DEFAULT '',
  client_education varchar(200) NOT NULL DEFAULT '',
  client_occupation varchar(200) NOT NULL DEFAULT '',
  source_page varchar(200) NOT NULL DEFAULT '/',
  status varchar(20) NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'contacted', 'closed'))
);
CREATE INDEX IF NOT EXISTS inquiries_created_at_idx ON public.inquiries(created_at DESC);
CREATE TABLE IF NOT EXISTS public.inquiry_rate_limits (
  client_hash varchar(64) PRIMARY KEY,
  window_start timestamptz NOT NULL,
  attempts integer NOT NULL
);
COMMIT;

-- View inquiries privately in Neon's Tables view or SQL Editor:
-- SELECT * FROM public.inquiries ORDER BY created_at DESC;
-- Optional periodic cleanup of expired rate-limit keys:
-- DELETE FROM public.inquiry_rate_limits WHERE window_start < now() - interval '1 day';
