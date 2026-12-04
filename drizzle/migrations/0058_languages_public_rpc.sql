DROP POLICY "read languages" ON public.languages;
CREATE POLICY "authenticated read languages" ON public.languages FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
REVOKE SELECT ON public.languages FROM anon;
CREATE OR REPLACE FUNCTION public.public_languages()
RETURNS TABLE(code text, native_name text, sort_order integer, flag_svg text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT code, native_name, sort_order, flag_svg FROM public.languages ORDER BY sort_order, code $$;
REVOKE EXECUTE ON FUNCTION public.public_languages() FROM public;
GRANT EXECUTE ON FUNCTION public.public_languages() TO anon, authenticated, service_role;