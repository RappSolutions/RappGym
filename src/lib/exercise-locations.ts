import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/** Equipment/station present at a location (gym_equipment row). */
export type GymEquipment = { gym_id: string; equipment_id: string; max_load_kg?: number | null };

export const gymEquipmentQuery = queryOptions({
  queryKey: ["gym-equipment"],
  queryFn: async () => {
    const { data, error } = await supabase.from("gym_equipment").select("gym_id,equipment_id,max_load_kg");
    if (error) throw error;
    return data as GymEquipment[];
  },
});

export function equipmentAt(links: GymEquipment[], gymId: string): Set<string> {
  return new Set(links.filter((l) => l.gym_id === gymId).map((l) => l.equipment_id));
}

/** Exercises available at a location: no equipment required, or the location has it. No location means every exercise. */
export function exercisesAtLocation<T extends { equipment_id: string | null }>(exercises: T[], links: GymEquipment[], gymId: string | null): T[] {
  if (!gymId) return exercises;
  const have = equipmentAt(links, gymId);
  return exercises.filter((e) => !e.equipment_id || have.has(e.equipment_id));
}

/** Who may edit a location's equipment: the shared default only for admins, any other location only for its creator. */
export function canEditLocationEquipment(
  gym: { is_default: boolean; user_id: string | null },
  actor: { userId: string | null; isAdmin: boolean; readOnly: boolean },
): boolean {
  if (actor.readOnly || !actor.userId) return false;
  return gym.is_default ? actor.isAdmin : gym.user_id === actor.userId;
}

export type EquipmentGroup<Q, C> = { categoryId: string | null; category: C | null; sort: number; items: Q[] };

/** Groups equipment under the category most of its exercises belong to (ties: lowest sort); unused equipment lands in a trailing null group. */
export function groupEquipmentByCategory<
  Q extends { id: string },
  E extends { equipment_id: string | null; category_id: string; category_sort: number },
>(equipment: Q[], exercises: E[], categoryOf: (e: E) => unknown = () => null): EquipmentGroup<Q, unknown>[] {
  const groups = new Map<string | null, EquipmentGroup<Q, unknown>>();
  for (const q of equipment) {
    const counts = new Map<string, { n: number; sort: number; ex: E }>();
    for (const e of exercises) {
      if (e.equipment_id !== q.id) continue;
      const c = counts.get(e.category_id) ?? { n: 0, sort: e.category_sort, ex: e };
      c.n += 1;
      counts.set(e.category_id, c);
    }
    let best: [string, { n: number; sort: number; ex: E }] | null = null;
    for (const entry of counts) {
      if (!best || entry[1].n > best[1].n || (entry[1].n === best[1].n && entry[1].sort < best[1].sort)) best = entry;
    }
    const key = best?.[0] ?? null;
    const g = groups.get(key) ?? {
      categoryId: key,
      category: best ? categoryOf(best[1].ex) : null,
      sort: best ? best[1].sort : Number.POSITIVE_INFINITY,
      items: [],
    };
    g.items.push(q);
    groups.set(key, g);
  }
  return [...groups.values()].sort((a, b) => a.sort - b.sort);
}
