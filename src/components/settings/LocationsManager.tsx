import { confirmDialog } from "@/components/shared/ConfirmHost";
import { useEffect, useState } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Check,
  ChevronDown,
  ChevronRight,
  Dumbbell,
  MapPin,
  Pencil,
  Trash2,
  X,
  Globe,
  Lock,
  MoreHorizontal,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useLanguage } from "@/lib/i18n";
import { exerciseEquipmentQuery, exercisesQuery, gymsQuery, type Gym } from "@/lib/gym";
import { equipmentAt, exercisesAtLocation, gymEquipmentQuery } from "@/lib/exercise-locations";
import { useSelectedGym } from "@/hooks/use-gym";
import { useIsAdmin } from "@/lib/roles";
import { useUserView } from "@/lib/user-view";
import { LocationEquipmentEditor } from "@/components/settings/LocationEquipmentEditor";
import { LocationCreateForm, useLocationCreateAccess } from "@/components/settings/LocationCreateForm";

export function LocationsManager() {
  const { isAdmin } = useIsAdmin();
  const { readOnly } = useUserView();
  const [owner, setOwner] = useState<string | null>(null);
  useEffect(() => {
    void supabase.auth.getUser().then((r) => setOwner(r.data.user?.id ?? null));
  }, []);
  const canCreate = useLocationCreateAccess(owner);
  const { t, refName } = useLanguage();
  const { data: exercises } = useSuspenseQuery(exercisesQuery);
  const { data: links } = useSuspenseQuery(gymEquipmentQuery);
  const { data: equipment } = useSuspenseQuery(exerciseEquipmentQuery);
  const [openId, setOpenId] = useState<string | null>(null);
  const qc = useQueryClient();
  const { data: gyms } = useSuspenseQuery(gymsQuery);
  const [selected, setSelected] = useSelectedGym();
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState({ name: "", description: "" });
  const refresh = () => qc.invalidateQueries({ queryKey: ["gyms"] });
  async function save(g: Gym) {
    if (!draft.name.trim()) return;
    const { error } = await supabase
      .from("gyms")
      .update({ name: draft.name.trim(), description: draft.description.trim() })
      .eq("id", g.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    setEditing(null);
    refresh();
  }
  async function togglePublic(g: Gym) {
    const { error } = await supabase
      .from("gyms")
      .update({ is_public: !g.is_public })
      .eq("id", g.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    refresh();
  }
  async function remove(g: Gym) {
    if (!(await confirmDialog(t("locationsManager.delete", { name: g.name })))) return;
    const { error } = await supabase.from("gyms").delete().eq("id", g.id);
    if (error) {
      toast.error(
        error.code === "23503" ? t("locationsManager.thisLocationIsUsedIn") : error.message,
      );
      return;
    }
    if (selected === g.id) setSelected(null);
    refresh();
  }

  return (
    <section className="space-y-3">
      <p className="text-sm text-muted-foreground">
        {t("locationsManager.whereYouTrainEveryLogged")}
      </p>
      {gyms
        .filter((g) => (g.is_default && isAdmin) || (!g.is_default && (isAdmin || g.user_id === owner)))
        .sort((a, b) => Number(b.is_default) - Number(a.is_default))
        .map((g) =>
          editing === g.id ? (
            <div
              key={g.id}
              className="grid gap-2 rounded-lg border p-2 sm:grid-cols-[1fr_1fr_auto]"
            >
              <Input
                aria-label={t("common.name")}
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              />
              <Input
                aria-label={t("locationsManager.description")}
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
              />
              <div className="flex gap-1">
                <Button size="icon" onClick={() => void save(g)} aria-label={t("common.save")}>
                  <Check />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => setEditing(null)}
                  aria-label={t("common.cancel")}
                >
                  <X />
                </Button>
              </div>
            </div>
          ) : (
            <div key={g.id} className="rounded-lg border">
              <div className="flex items-center gap-3 p-3">
                <MapPin className="h-5 w-5 shrink-0 text-primary" />
                <div className="min-w-0 flex-1">
                  <div className="flex min-w-0 items-center gap-2 font-semibold">
                    <span className="truncate">{g.name}</span>
                    {g.is_default && (
                      <span className="shrink-0 rounded border px-1.5 text-xs font-normal text-muted-foreground">
                        {t("aiUsageManager.default")}
                      </span>
                    )}
                  </div>
                  {g.description && (
                    <div className="text-sm text-muted-foreground">{g.description}</div>
                  )}
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button size="icon" variant="ghost" className="shrink-0" aria-label={t("common.edit")}>
                      <MoreHorizontal />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      onSelect={() => {
                        setEditing(g.id);
                        setDraft({ name: g.name, description: g.description });
                      }}
                    >
                      <Pencil /> {t("common.edit")}
                    </DropdownMenuItem>
                    {isAdmin && !g.is_default && (
                      <DropdownMenuItem onSelect={() => void togglePublic(g)}>
                        {g.is_public ? <Globe /> : <Lock />}
                        {g.is_public
                          ? t("locationsManager.sharedWithAllUsers")
                          : t("locationsManager.ownerAndAdminOnly")}
                      </DropdownMenuItem>
                    )}
                    {!g.is_default && (
                      <DropdownMenuItem onSelect={() => void remove(g)}>
                        <Trash2 /> {t("common.delete")}
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
              {(() => {
                const here = equipmentAt(links, g.id);
                const open = openId === g.id;
                const available = exercisesAtLocation(exercises, links, g.id).length;
                return (
                  <div className="border-t px-3 py-2">
                    <Button
                      variant="ghost"
                      className="h-auto w-full justify-start gap-2 px-0"
                      aria-expanded={open}
                      onClick={() => setOpenId(open ? null : g.id)}
                    >
                      {open ? (
                        <ChevronDown className="size-4" />
                      ) : (
                        <ChevronRight className="size-4" />
                      )}
                      <Dumbbell className="size-4 text-primary" />
                      {t("locationsManager.equipmentHere")}
                      <span className="ml-auto text-sm text-muted-foreground">
                        {t("locationsManager.equipmentCount", {
                          have: here.size,
                          all: equipment.length,
                          exercises: available,
                        })}
                      </span>
                    </Button>
                    {open && <LocationEquipmentEditor gym={g} />}
                  </div>
                );
              })()}
            </div>
          ),
        )}
      {canCreate && !readOnly ? (
        <LocationCreateForm
          owner={owner}
          canCreate={canCreate}
          readOnly={readOnly}
          onAdded={setOpenId}
        />
      ) : (
        <p className="text-sm text-muted-foreground">{t("account.locationTeaser")}</p>
      )}
    </section>
  );
}
