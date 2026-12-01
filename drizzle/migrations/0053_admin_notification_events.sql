CREATE TABLE public.admin_notification_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  event_type text NOT NULL CHECK (event_type IN ('new_user','first_workout','ai_request','ai_quota_exceeded')),
  event_key text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  sent_at timestamptz,
  CONSTRAINT admin_notification_events_unique UNIQUE (user_id, event_type, event_key)
);
GRANT ALL ON public.admin_notification_events TO service_role;
ALTER TABLE public.admin_notification_events ENABLE ROW LEVEL SECURITY;
-- No policies: server-only (service role). Backfill so existing users/workouts never trigger mails.
INSERT INTO public.admin_notification_events (user_id, event_type, event_key, sent_at)
SELECT id, 'new_user', '1', now() FROM auth.users ON CONFLICT DO NOTHING;
INSERT INTO public.admin_notification_events (user_id, event_type, event_key, sent_at)
SELECT DISTINCT user_id, 'first_workout', '1', now() FROM public.workouts WHERE completed_at IS NOT NULL ON CONFLICT DO NOTHING;