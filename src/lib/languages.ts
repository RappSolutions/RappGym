import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const languagesQuery = queryOptions({
  queryKey: ["languages"],
  queryFn: async () => {
    const { data, error } = await supabase.from("languages").select("*").order("sort_order").order("code");
    if (error) throw error;
    return data;
  },
  staleTime: 60_000,
});
