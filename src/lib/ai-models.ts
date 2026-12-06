import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const aiCatalogueQuery = queryOptions({
  queryKey: ["ai-catalogue"],
  queryFn: async () => {
    const [models, providers, active] = await Promise.all([
      supabase.from("ai_models").select("*").order("display_name"),
      supabase.from("ai_providers").select("*"),
      supabase.from("ai_active_models").select("*"),
    ]);
    if (models.error || providers.error || active.error) throw new Error(models.error?.message ?? providers.error?.message ?? active.error?.message);
    return { models: models.data ?? [], providers: providers.data ?? [], active: active.data ?? [] };
  },
});