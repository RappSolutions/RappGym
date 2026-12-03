import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useLanguage } from "@/lib/i18n";
import { exerciseEquipmentQuery } from "@/lib/gym";

export function useLocationCreateAccess(owner: string | null) {
  const { data: canCreate = false } = useQuery({
    queryKey: ["supporter-access", owner],
    enabled: !!owner,
    queryFn: async () => {
      if (!owner) return false;
      const result = await supabase.rpc("has_supporter_access", { _user_id: owner });
      if (result.error) throw result.error;
      return result.data;
    },
  });
  return canCreate;
}

export function LocationCreateForm({
  owner,
  canCreate,
  readOnly,
  onAdded,
}: {
  owner: string | null;
  canCreate: boolean;
  readOnly: boolean;
  onAdded?: (gymId: string) => void;
}) {
  const { t } = useLanguage();
  const qc = useQueryClient();
  const { data: equipment = [] } = useQuery(exerciseEquipmentQuery);
  const [fresh, setFresh] = useState({ name: "", description: "" });
  const [busy, setBusy] = useState(false);

  async function add(event: React.FormEvent) {
    event.preventDefault();
    if (!fresh.name.trim() || readOnly || !canCreate || !owner || busy) return;
    setBusy(true);
    try {
      const { data: created, error } = await supabase
        .from("gyms")
        .insert({
          name: fresh.name.trim(),
          description: fresh.description.trim(),
          user_id: owner,
          is_public: false,
        })
        .select("id")
        .single();
      if (error) {
        toast.error(error.message);
        return;
      }
      if (equipment.length) {
        const { error: linkError } = await supabase
          .from("gym_equipment")
          .insert(equipment.map((item) => ({ equipment_id: item.id, gym_id: created.id })));
        if (linkError) toast.error(linkError.message);
      }
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["gyms"] }),
        qc.invalidateQueries({ queryKey: ["gym-equipment"] }),
      ]);
      setFresh({ name: "", description: "" });
      onAdded?.(created.id);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={add} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
      <Input
        value={fresh.name}
        onChange={(event) => setFresh({ ...fresh, name: event.target.value })}
        placeholder={t("locationsManager.newLocationEGSats")}
        disabled={busy}
      />
      <Input
        value={fresh.description}
        onChange={(event) => setFresh({ ...fresh, description: event.target.value })}
        placeholder={t("locationsManager.descriptionOptional")}
        disabled={busy}
      />
      <Button type="submit" variant="secondary" disabled={busy}>
        <Plus />
        {t("common.add")}
      </Button>
    </form>
  );
}
