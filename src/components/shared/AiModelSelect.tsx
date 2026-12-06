import { useQuery } from "@tanstack/react-query";
import { aiCatalogueQuery } from "@/lib/ai-models";
import type { AiModel, AiPurpose } from "@/lib/ai-model-policy";
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { ChevronDown } from "lucide-react";
import { useLanguage } from "@/lib/i18n";

/** Shared selector: active choice is derived from the catalogue, never config. */
export function AiModelSelect({ purpose, value, onChange, disabled = false }: { purpose: AiPurpose; value?: string; onChange: (id: string) => void; disabled?: boolean }) {
  const { t } = useLanguage();
  const { data, error } = useQuery(aiCatalogueQuery);
  const selected = value ?? data?.active.find((row) => row.purpose === purpose)?.model_id;
  const label = (model: AiModel) => `${data?.providers.find((p) => p.id === model.provider_id)?.name ?? ""} · ${model.display_name} · ${purpose === "text" ? t("aiModels.tokenPrice", { input: model.input_usd_per_mtoken, output: model.output_usd_per_mtoken }) : t("aiModels.imagePrice", { price: model.image_usd_per_image })}`;
  const current = data?.models.find((m) => m.id === selected);
  return <div className="min-w-0 space-y-1">
    <DropdownMenu>
      <DropdownMenuTrigger asChild><Button type="button" variant="outline" aria-label={t(`aiModels.${purpose}`)} disabled={disabled || !data} className="h-auto min-h-10 w-full justify-between text-left">
        <span className="min-w-0 whitespace-normal break-words">{current ? label(current) : t("aiModels.unavailable")}</span><ChevronDown className="size-4 shrink-0" />
      </Button></DropdownMenuTrigger>
      <DropdownMenuContent className="max-w-[calc(100vw-2rem)]"><DropdownMenuRadioGroup value={selected ?? ""} onValueChange={onChange}>
        {data?.models.filter((m) => m.purpose === purpose && m.is_active).map((model) => <DropdownMenuRadioItem key={model.id} value={model.id} className="whitespace-normal break-words">{label(model)}</DropdownMenuRadioItem>)}
      </DropdownMenuRadioGroup></DropdownMenuContent>
    </DropdownMenu>
    {error && <p role="alert" className="text-xs text-destructive">{t("aiModels.unavailable")}</p>}
  </div>;
}