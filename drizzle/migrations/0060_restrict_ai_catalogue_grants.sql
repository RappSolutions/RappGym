REVOKE ALL ON TABLE public.ai_providers, public.ai_models, public.ai_active_models FROM anon;
REVOKE ALL ON TABLE public.ai_providers, public.ai_models, public.ai_active_models FROM authenticated;
GRANT SELECT ON TABLE public.ai_providers, public.ai_models, public.ai_active_models TO authenticated;
GRANT ALL ON TABLE public.ai_providers, public.ai_models, public.ai_active_models TO service_role;