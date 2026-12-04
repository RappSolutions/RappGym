CREATE TABLE public.languages (code text PRIMARY KEY CHECK (code ~ '^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$'), native_name text NOT NULL, sort_order integer NOT NULL, flag_svg text);
GRANT SELECT ON public.languages TO anon, authenticated;
GRANT ALL ON public.languages TO service_role;
ALTER TABLE public.languages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read languages" ON public.languages FOR SELECT TO anon, authenticated USING (true);
INSERT INTO public.languages(code,native_name,sort_order,flag_svg) VALUES
('en','English',0,'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 16"><clipPath id="u"><path d="M0 0h24v16H0z"/></clipPath><g clip-path="url(#u)"><path fill="#012169" d="M0 0h24v16H0z"/><path stroke="#fff" stroke-width="3.2" d="M0 0l24 16M24 0L0 16"/><path stroke="#c8102e" stroke-width="1.6" d="M0 0l24 16M24 0L0 16"/><path stroke="#fff" stroke-width="5.3" d="M12 0v16M0 8h24"/><path stroke="#c8102e" stroke-width="3.2" d="M12 0v16M0 8h24"/></g></svg>'),
('sv','Svenska',1,'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 16"><path fill="#006aa7" d="M0 0h24v16H0z"/><path fill="#fecc00" d="M7 0h3v16H7z"/><path fill="#fecc00" d="M0 6.5h24v3H0z"/></svg>'),
('de','Deutsch',2,'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 16"><path fill="#ffce00" d="M0 0h24v16H0z"/><path fill="#000" d="M0 0h24v5.333H0z"/><path fill="#d00" d="M0 5.333h24v5.334H0z"/></svg>'),
('fr','Français',3,'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 16"><path fill="#fff" d="M0 0h24v16H0z"/><path fill="#002654" d="M0 0h8v16H0z"/><path fill="#ed2939" d="M16 0h8v16h-8z"/></svg>'),
('es','Español',4,'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 16"><path fill="#aa151b" d="M0 0h24v16H0z"/><path fill="#f1bf00" d="M0 4h24v8H0z"/></svg>'),
('fi','Suomi',5,'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 16"><path fill="#fff" d="M0 0h24v16H0z"/><path fill="#003580" d="M6.5 0h4.5v16H6.5z"/><path fill="#003580" d="M0 5.75h24v4.5H0z"/></svg>');
CREATE TABLE public.exercise_translations (exercise_id uuid NOT NULL REFERENCES public.exercises(id) ON DELETE CASCADE, language_code text NOT NULL REFERENCES public.languages(code) CHECK (language_code <> 'en'), name text NOT NULL, instructions text NOT NULL, PRIMARY KEY (exercise_id,language_code));
GRANT SELECT, INSERT, UPDATE, DELETE ON public.exercise_translations TO authenticated;
GRANT ALL ON public.exercise_translations TO service_role;
ALTER TABLE public.exercise_translations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "parent read" ON public.exercise_translations FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.exercises p WHERE p.id = exercise_id));
CREATE POLICY "admin writes" ON public.exercise_translations FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin') AND NOT public.user_view_active()) WITH CHECK (public.has_role(auth.uid(),'admin') AND NOT public.user_view_active());
LOCK TABLE public.exercises IN ACCESS EXCLUSIVE MODE;
INSERT INTO public.exercise_translations SELECT p.id, t.key, COALESCE(t.value->>'name',''), COALESCE(t.value->>'instructions','') FROM public.exercises p CROSS JOIN LATERAL jsonb_each(p.translations) t;
DO $$ BEGIN
 IF (SELECT count(*) FROM public.exercise_translations) <> (SELECT count(*) FROM public.exercises CROSS JOIN LATERAL jsonb_each(translations)) THEN RAISE EXCEPTION 'exercise_translations row count mismatch'; END IF;
 IF EXISTS (SELECT 1 FROM public.exercises p CROSS JOIN LATERAL jsonb_each(p.translations) t LEFT JOIN public.exercise_translations c ON c.exercise_id=p.id AND c.language_code=t.key WHERE c.exercise_id IS NULL OR c.name IS DISTINCT FROM COALESCE(t.value->>'name','') OR c.instructions IS DISTINCT FROM COALESCE(t.value->>'instructions','')) THEN RAISE EXCEPTION 'exercise_translations value mismatch'; END IF;
END $$;
ALTER TABLE public.exercises DROP COLUMN translations;
CREATE TABLE public.category_translations (category_id uuid NOT NULL REFERENCES public.exercise_categories(id) ON DELETE CASCADE, language_code text NOT NULL REFERENCES public.languages(code) CHECK (language_code <> 'en'), name text NOT NULL, PRIMARY KEY (category_id,language_code));
GRANT SELECT, INSERT, UPDATE, DELETE ON public.category_translations TO authenticated;
GRANT ALL ON public.category_translations TO service_role;
ALTER TABLE public.category_translations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "parent read" ON public.category_translations FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.exercise_categories p WHERE p.id = category_id));
CREATE POLICY "admin writes" ON public.category_translations FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin') AND NOT public.user_view_active()) WITH CHECK (public.has_role(auth.uid(),'admin') AND NOT public.user_view_active());
LOCK TABLE public.exercise_categories IN ACCESS EXCLUSIVE MODE;
INSERT INTO public.category_translations SELECT p.id, t.key, COALESCE(t.value->>'name','') FROM public.exercise_categories p CROSS JOIN LATERAL jsonb_each(p.translations) t;
DO $$ BEGIN
 IF (SELECT count(*) FROM public.category_translations) <> (SELECT count(*) FROM public.exercise_categories CROSS JOIN LATERAL jsonb_each(translations)) THEN RAISE EXCEPTION 'category_translations row count mismatch'; END IF;
 IF EXISTS (SELECT 1 FROM public.exercise_categories p CROSS JOIN LATERAL jsonb_each(p.translations) t LEFT JOIN public.category_translations c ON c.category_id=p.id AND c.language_code=t.key WHERE c.category_id IS NULL OR c.name IS DISTINCT FROM COALESCE(t.value->>'name','')) THEN RAISE EXCEPTION 'category_translations value mismatch'; END IF;
END $$;
ALTER TABLE public.exercise_categories DROP COLUMN translations;
CREATE TABLE public.equipment_translations (equipment_id uuid NOT NULL REFERENCES public.exercise_equipment(id) ON DELETE CASCADE, language_code text NOT NULL REFERENCES public.languages(code) CHECK (language_code <> 'en'), name text NOT NULL, PRIMARY KEY (equipment_id,language_code));
GRANT SELECT, INSERT, UPDATE, DELETE ON public.equipment_translations TO authenticated;
GRANT ALL ON public.equipment_translations TO service_role;
ALTER TABLE public.equipment_translations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "parent read" ON public.equipment_translations FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.exercise_equipment p WHERE p.id = equipment_id));
CREATE POLICY "admin writes" ON public.equipment_translations FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin') AND NOT public.user_view_active()) WITH CHECK (public.has_role(auth.uid(),'admin') AND NOT public.user_view_active());
LOCK TABLE public.exercise_equipment IN ACCESS EXCLUSIVE MODE;
INSERT INTO public.equipment_translations SELECT p.id, t.key, COALESCE(t.value->>'name','') FROM public.exercise_equipment p CROSS JOIN LATERAL jsonb_each(p.translations) t;
DO $$ BEGIN
 IF (SELECT count(*) FROM public.equipment_translations) <> (SELECT count(*) FROM public.exercise_equipment CROSS JOIN LATERAL jsonb_each(translations)) THEN RAISE EXCEPTION 'equipment_translations row count mismatch'; END IF;
 IF EXISTS (SELECT 1 FROM public.exercise_equipment p CROSS JOIN LATERAL jsonb_each(p.translations) t LEFT JOIN public.equipment_translations c ON c.equipment_id=p.id AND c.language_code=t.key WHERE c.equipment_id IS NULL OR c.name IS DISTINCT FROM COALESCE(t.value->>'name','')) THEN RAISE EXCEPTION 'equipment_translations value mismatch'; END IF;
END $$;
ALTER TABLE public.exercise_equipment DROP COLUMN translations;
ALTER TABLE public.training_ai_history DROP CONSTRAINT training_ai_history_language_check;
ALTER TABLE public.training_ai_history ADD CONSTRAINT training_ai_history_language_fkey FOREIGN KEY (language) REFERENCES public.languages(code);