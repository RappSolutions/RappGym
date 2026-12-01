DROP POLICY IF EXISTS "own delete" ON public.training_ai_history;
DROP POLICY IF EXISTS "own update" ON public.training_ai_history;
REVOKE UPDATE, DELETE ON public.training_ai_history FROM authenticated, anon;
DROP POLICY IF EXISTS "read all" ON public.exercise_locations;
CREATE POLICY "own or admin select" ON public.exercise_locations FOR SELECT TO authenticated USING (user_id = (SELECT public.effective_user_id()) OR public.has_role(auth.uid(),'admin'));