ALTER TABLE public.exercise_categories RENAME COLUMN color_token TO color;
ALTER TABLE public.exercise_categories ALTER COLUMN color DROP DEFAULT;
ALTER TABLE public.exercise_categories ALTER COLUMN color SET NOT NULL;
ALTER TABLE public.exercise_categories ADD CONSTRAINT exercise_categories_color_hex CHECK (color ~ '^#[0-9a-f]{6}$');