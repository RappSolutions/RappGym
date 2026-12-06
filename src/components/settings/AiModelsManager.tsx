import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AiModelSelect } from "@/components/shared/AiModelSelect";
import type { AiPurpose } from "@/lib/ai-model-policy";
import { useLanguage } from "@/lib/i18n";
import { useIsAdmin } from "@/lib/roles";

export function AiModelsManager() {
  const { t } = useLanguage();
  const { isAdmin } = useIsAdmin();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  async function change(purpose: AiPurpose, id: string) {
    if (!isAdmin || busy) return;
    setBusy(true); setError(false);
    try {
      const result = await supabase.rpc("set_active_ai_model", { _purpose: purpose, _model_id: id });
      if (result.error) throw result.error;
      await queryClient.invalidateQueries({ queryKey: ["ai-catalogue"] });
    } catch { setError(true); } finally { setBusy(false); }
  }
  if (!isAdmin) return null;
  return <div className="space-y-3">{(["text", "image"] as const).map((purpose) => <div key={purpose} className="grid gap-1 sm:grid-cols-[8rem_minmax(0,1fr)] sm:items-center">
    <span className="text-sm font-medium">{t(`aiModels.${purpose}`)}</span>
    <AiModelSelect purpose={purpose} onChange={(id) => void change(purpose, id)} disabled={busy} />
  </div>)}{error && <p role="alert" className="text-sm text-destructive">{t("common.couldNotSaveTryAgain")}</p>}</div>;
}