import { useState } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useLanguage } from "@/lib/i18n";
import { exerciseEquipmentQuery, exercisesQuery, type Gym } from "@/lib/gym";
import { equipmentAt, gymEquipmentQuery } from "@/lib/exercise-locations";
import { intlLocale } from "@/lib/i18n-core";
import { LocationPhotoScan } from "@/components/settings/LocationPhotoScan";

/** Equipment editor for one location, shared by Settings and the location drawer. */
export function LocationEquipmentEditor({ gym }: { gym: Gym }) {
  const { t, refName, language } = useLanguage();
  const qc = useQueryClient();
  const { data: exercises } = useSuspenseQuery(exercisesQuery);
  const { data: links } = useSuspenseQuery(gymEquipmentQuery);
  const { data: equipment } = useSuspenseQuery(exerciseEquipmentQuery);
  const [busy, setBusy] = useState(false);
  const here = equipmentAt(links, gym.id);
  const refreshLinks = () => qc.invalidateQueries({ queryKey: ["gym-equipment"] });

  async function addLinks(ids: string[]) {
    const rows = ids.filter((id) => !here.has(id)).map((equipment_id) => ({ gym_id: gym.id, equipment_id }));
    if (!rows.length) return;
    setBusy(true);
    const { error } = await supabase.from("gym_equipment").insert(rows);
    setBusy(false);
    if (error) toast.error(error.message);
    await refreshLinks();
  }
  async function removeLinks(ids: string[]) {
    if (!ids.length) return;
    setBusy(true);
    const { error } = await supabase.from("gym_equipment").delete().eq("gym_id", gym.id).in("equipment_id", ids);
    setBusy(false);
    if (error) toast.error(error.message);
    await refreshLinks();
  }
  async function setMax(equipmentId: string, raw: string) {
    const v = raw.trim() === "" ? null : Number(raw.replace(",", "."));
    if (v !== null && !(v > 0)) {
      toast.error(t("locationsManager.maxLoadInvalid"));
      return;
    }
    const { error } = await supabase
      .from("gym_equipment")
      .update({ max_load_kg: v })
      .eq("gym_id", gym.id)
      .eq("equipment_id", equipmentId);
    if (error) toast.error(error.message);
    await refreshLinks();
  }
  async function applyScan(ids: string[], note0: string) {
    const keep = new Set(ids);
    await removeLinks([...here].filter((id) => !keep.has(id)));
    await addLinks(ids);
    const note = `${t("locationsManager.equipment")}: ${note0}`;
    const description = (
      gym.description
        ? `${gym.description.split(/\s*—?\s*(?:Utrustning|Equipment): /)[0]!.trim()} — ${note}`
        : note
    ).slice(0, 300);
    await supabase.from("gyms").update({ description }).eq("id", gym.id);
    void qc.invalidateQueries({ queryKey: ["gyms"] });
  }

  const sorted = [...equipment].sort((a, b) => refName(a).localeCompare(refName(b), intlLocale(language)));
  const ids = sorted.map((q) => q.id);
  const have = ids.filter((id) => here.has(id)).length;

  return (
    <div className="space-y-3">
      <LocationPhotoScan gymId={gym.id} onApply={(ids, eq) => applyScan(ids, eq)} />
      <div className="rounded-lg border">
        <div className="flex items-center gap-1 border-b px-2 py-1">
          <span className="flex-1 text-sm font-medium">{t("locationsManager.equipment")} <span className="text-xs text-muted-foreground">{have}/{ids.length}</span></span>
          <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" disabled={busy || have === ids.length} onClick={() => void addLinks(ids)}>{t("locationsManager.all")}</Button>
          <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" disabled={busy || have === 0} onClick={() => void removeLinks(ids.filter((id) => here.has(id)))}>{t("locationsManager.none")}</Button>
        </div>
        <div className="grid gap-x-4 gap-y-1 px-3 py-2 sm:grid-cols-2 lg:grid-cols-3">
          {sorted.map((q) => {
                    const n = exercises.filter((e) => e.equipment_id === q.id).length;
                    const link = links.find((l) => l.gym_id === gym.id && l.equipment_id === q.id);
                    return (
                      <div key={q.id} className="flex items-center gap-2 text-sm">
                        <label className="flex min-w-0 flex-1 items-center gap-2">
                          <input
                            type="checkbox"
                            className="size-4"
                            checked={!!link}
                            disabled={busy}
                            onChange={() => void (link ? removeLinks([q.id]) : addLinks([q.id]))}
                          />
                          <span className="truncate">{refName(q)}</span>
                          <span className="text-xs text-muted-foreground">({n})</span>
                        </label>
                        {link && (
                          <Input
                            key={`${link.max_load_kg ?? ""}`}
                            inputMode="decimal"
                            defaultValue={link.max_load_kg ?? ""}
                            placeholder={t("locationsManager.maxKg")}
                            aria-label={t("locationsManager.maxLoadFor", { name: refName(q) })}
                            className="h-7 w-20 text-xs"
                            onBlur={(e) => {
                              if (e.target.value.trim() !== String(link.max_load_kg ?? ""))
                                void setMax(q.id, e.target.value);
                            }}
                          />
                        )}
                      </div>
                    );
          })}
        </div>
      </div>
      <p className="text-xs text-muted-foreground">{t("locationsManager.noEquipmentAlways")}</p>
    </div>
  );
}
