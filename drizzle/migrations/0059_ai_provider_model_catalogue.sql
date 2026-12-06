CREATE TABLE public.ai_providers (
 id text PRIMARY KEY CHECK (btrim(id) <> ''),
 name text NOT NULL CHECK (btrim(name) <> ''),
 kind text NOT NULL CHECK (kind IN ('lovable_gateway','azure_openai')),
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.ai_providers TO authenticated;
GRANT ALL ON public.ai_providers TO service_role;
ALTER TABLE public.ai_providers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated catalogue read" ON public.ai_providers FOR SELECT TO authenticated USING (true);

CREATE TABLE public.ai_models (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 provider_id text NOT NULL REFERENCES public.ai_providers(id) ON DELETE RESTRICT,
 purpose text NOT NULL CHECK (purpose IN ('text','image')),
 model_name text NOT NULL CHECK (btrim(model_name) <> ''),
 display_name text NOT NULL CHECK (btrim(display_name) <> ''),
 input_usd_per_mtoken numeric CHECK (input_usd_per_mtoken >= 0),
 output_usd_per_mtoken numeric CHECK (output_usd_per_mtoken >= 0),
 image_usd_per_image numeric CHECK (image_usd_per_image >= 0),
 is_active boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(provider_id, model_name, purpose),
 UNIQUE(id, purpose),
 CHECK ((purpose='text' AND input_usd_per_mtoken IS NOT NULL AND output_usd_per_mtoken IS NOT NULL AND image_usd_per_image IS NULL) OR (purpose='image' AND image_usd_per_image IS NOT NULL AND input_usd_per_mtoken IS NULL AND output_usd_per_mtoken IS NULL))
);
GRANT SELECT ON public.ai_models TO authenticated;
GRANT ALL ON public.ai_models TO service_role;
ALTER TABLE public.ai_models ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated catalogue read" ON public.ai_models FOR SELECT TO authenticated USING (true);

CREATE TABLE public.ai_active_models (
 purpose text PRIMARY KEY CHECK (purpose IN ('text','image')),
 model_id uuid NOT NULL,
 updated_at timestamptz NOT NULL DEFAULT now(),
 updated_by uuid,
 FOREIGN KEY(model_id,purpose) REFERENCES public.ai_models(id,purpose) ON DELETE RESTRICT
);
GRANT SELECT ON public.ai_active_models TO authenticated;
GRANT ALL ON public.ai_active_models TO service_role;
ALTER TABLE public.ai_active_models ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated catalogue read" ON public.ai_active_models FOR SELECT TO authenticated USING (true);

CREATE FUNCTION public.validate_active_ai_model() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 PERFORM 1 FROM public.ai_models WHERE id=NEW.model_id AND is_active FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION 'AI model is inactive or missing'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER validate_active_ai_model BEFORE INSERT OR UPDATE ON public.ai_active_models FOR EACH ROW EXECUTE FUNCTION public.validate_active_ai_model();

CREATE FUNCTION public.set_active_ai_model(_purpose text, _model_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'admin') OR public.user_view_active() THEN RAISE EXCEPTION 'Forbidden'; END IF;
 INSERT INTO public.ai_active_models(purpose,model_id,updated_by) VALUES(_purpose,_model_id,auth.uid())
 ON CONFLICT(purpose) DO UPDATE SET model_id=excluded.model_id, updated_by=excluded.updated_by, updated_at=now();
END $$;
REVOKE ALL ON FUNCTION public.set_active_ai_model(text,uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_active_ai_model(text,uuid) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.validate_active_ai_model() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.validate_active_ai_model() TO service_role;

ALTER TABLE public.training_ai_history ADD COLUMN model_id uuid REFERENCES public.ai_models(id) ON DELETE RESTRICT;
CREATE INDEX training_ai_history_model_id_idx ON public.training_ai_history(model_id);
COMMENT ON COLUMN public.training_ai_history.model_id IS 'Model identity for new runs only; legacy history remains NULL, never backfilled.';
COMMENT ON COLUMN public.training_ai_history.model IS 'Recorded model/deployment name; preserved for legacy rows and as a generation-time snapshot.';

INSERT INTO public.ai_providers(id,name,kind) VALUES ('lovable','Lovable AI','lovable_gateway'),('foundry','Microsoft Foundry','azure_openai');
INSERT INTO public.ai_models(id,provider_id,purpose,model_name,display_name,input_usd_per_mtoken,output_usd_per_mtoken,image_usd_per_image) VALUES
 ('a1000000-0000-4000-8000-000000000001','lovable','text','openai/gpt-6-astra','GPT-6 Astra',1.25,10,NULL),
 ('a1000000-0000-4000-8000-000000000002','lovable','image','openai/gpt-image-2.5-sunburst','GPT Image 2.5 Sunburst',NULL,NULL,0.15);
COMMENT ON COLUMN public.ai_models.image_usd_per_image IS 'Configured USD estimate per generated image, not a provider invoice; seed uses 0.15 USD.';
INSERT INTO public.ai_active_models(purpose,model_id) VALUES ('text','a1000000-0000-4000-8000-000000000001'),('image','a1000000-0000-4000-8000-000000000002');