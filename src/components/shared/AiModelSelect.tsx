import { useQuery } from "@tanstack/react-query";
import { aiCatalogueQuery } from "@/lib/ai-models";
import type { AiPurpose } from "@/lib/ai-model-policy";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useLanguage } from "@/lib/i18n";

/** Shared selector: active choice is derived from the catalogue, never config. */
export function AiModelSelect({ purpose, value, onChange, disabled = false }: { purpose: AiPurpose; value?: string; onChange: (id: string) => void; disabled?: boolean }) {
  const { t } = useLanguage();
  const { data, error } = useQuery(aiCatalogueQuery);
  const selected = value ?? data?.active.find((row) => row.purpose === purpose)?.model_id;
  return <div className="min-w-0 space-y-1">
    <Select value={selected ?? ""} onValueChange={onChange} disabled={disabled || !data}>
      <SelectTrigger aria-label={t(`aiModels.${purpose}`)} className="w-full"><SelectValue placeholder={t("aiModels.unavailable")} /></SelectTrigger>
      <SelectContent>{data?.models.filter((m) => m.purpose === purpose && m.is_active).map((model) => <SelectItem key={model.id} value={model.id}>
        {data.providers.find((p) => p.id === model.provider_id)?.name} · {model.display_name} · {purpose === "text" ? t("aiModels.tokenPrice", { input: model.input_usd_per_mtoken, output: model.output_usd_per_mtoken }) : t("aiModels.imagePrice", { price: model.image_usd_per_image })}
      </SelectItem>)}</SelectContent>
    </Select>
    {error && <p role="alert" className="text-xs text-destructive">{t("aiModels.unavailable")}</p>}
  </div>;
}