import { useState } from "react";
import { ChevronDown, ChevronRight, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useLanguage } from "@/lib/i18n";
import { groupByMonth } from "@/lib/month-groups";
import { todayISO } from "@/lib/gym";

export type AiHistoryRow = { id: string; generatedAt: string; request: { mode: "summary" | "plan"; purpose?: string | null; question?: string | null } };

/** Previous AI requests grouped per month (current month open), one dense row per request. */
export function AiHistoryList({ rows, selectedId, disabled, onOpen, onReuse }: {
  rows: readonly AiHistoryRow[]; selectedId: string | null; disabled: boolean;
  onOpen: (id: string) => void; onReuse: (row: AiHistoryRow) => void;
}) {
  const { t } = useLanguage();
  const [overrides, setOverrides] = useState<Map<string, boolean>>(new Map());
  const current = todayISO().slice(0, 7);
  const kind = (r: AiHistoryRow) => (r.request.mode === "plan" ? t("aiHistory.kindPlan") : r.request.question ? t("aiHistory.kindCustom") : t("aiHistory.kindAnalysis"));
  const firstLine = (r: AiHistoryRow) => (r.request.purpose || r.request.question || "").split("\n")[0] ?? "";
  return (
    <div className="space-y-1">
      <p className="text-sm font-semibold">{t("trainingInsights.aiHistory")}</p>
      <div className="divide-y rounded-lg border text-sm">
        {groupByMonth(rows, (r) => r.generatedAt.slice(0, 10)).map(({ month, items }) => {
          const open = overrides.get(month) ?? month === current;
          return (
            <div key={month}>
              <button type="button" aria-expanded={open} onClick={() => setOverrides((m) => new Map(m).set(month, !open))} className="flex w-full items-center gap-2 bg-muted/60 px-3 py-1.5 text-left text-xs font-semibold">
                {open ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
                <span className="tabular-nums">{month}</span>
                <span className="font-normal text-muted-foreground">({items.length})</span>
              </button>
              {open && items.map((r) => (
                <div key={r.id} className={`flex items-center gap-2 pl-3 pr-1 ${r.id === selectedId ? "bg-muted" : ""}`}>
                  <button type="button" disabled={disabled} onClick={() => onOpen(r.id)} className="flex min-w-0 flex-1 items-center gap-3 py-1.5 text-left">
                    <span className="w-24 shrink-0 tabular-nums text-muted-foreground">{r.generatedAt.slice(0, 10)}</span>
                    <span className="w-14 shrink-0 text-xs text-muted-foreground">{kind(r)}</span>
                    <span className="min-w-0 flex-1 truncate">{firstLine(r)}</span>
                  </button>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="ghost" size="icon" className="size-8 shrink-0" disabled={disabled} aria-label={t("trainingInsights.askTheSameAgain")} onClick={() => onReuse(r)}><RotateCw className="size-4" /></Button>
                      </TooltipTrigger>
                      <TooltipContent>{t("trainingInsights.askTheSameAgain")}</TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
