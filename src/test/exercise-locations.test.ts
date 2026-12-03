import { describe, expect, it } from "vitest";
import { exercisesAtLocation } from "@/lib/exercise-locations";

const ex = [{ id: "a", equipment_id: "cable" }, { id: "b", equipment_id: "press" }, { id: "c", equipment_id: null }];
const links = [{ gym_id: "G1", equipment_id: "cable" }, { gym_id: "G2", equipment_id: "press" }];

describe("exercisesAtLocation", () => {
  it("keeps exercises whose equipment is at the location plus equipment-free ones", () => {
    expect(exercisesAtLocation(ex, links, "G1").map((e) => e.id)).toEqual(["a", "c"]);
  });
  it("location without equipment only offers equipment-free exercises", () => {
    expect(exercisesAtLocation(ex, links, "G3").map((e) => e.id)).toEqual(["c"]);
  });
  it("no location means every exercise", () => {
    expect(exercisesAtLocation(ex, links, null)).toHaveLength(3);
  });
});

import { canEditLocationEquipment, groupEquipmentByCategory } from "@/lib/exercise-locations";

describe("canEditLocationEquipment", () => {
  const me = { userId: "u1", isAdmin: false, readOnly: false };
  const admin = { userId: "a1", isAdmin: true, readOnly: false };
  it("supporter edits only own locations", () => {
    expect(canEditLocationEquipment({ is_default: false, user_id: "u1" }, me)).toBe(true);
    expect(canEditLocationEquipment({ is_default: false, user_id: "u2" }, me)).toBe(false);
    expect(canEditLocationEquipment({ is_default: true, user_id: null }, me)).toBe(false);
  });
  it("admin edits the default and own, not supporter-created locations", () => {
    expect(canEditLocationEquipment({ is_default: true, user_id: null }, admin)).toBe(true);
    expect(canEditLocationEquipment({ is_default: false, user_id: "a1" }, admin)).toBe(true);
    expect(canEditLocationEquipment({ is_default: false, user_id: "u1" }, admin)).toBe(false);
  });
  it("read-only inspection never edits", () => {
    expect(canEditLocationEquipment({ is_default: true, user_id: null }, { ...admin, readOnly: true })).toBe(false);
  });
});

describe("groupEquipmentByCategory", () => {
  it("places equipment under its majority category and unused equipment last", () => {
    const eq = [{ id: "cable" }, { id: "mat" }, { id: "bar" }];
    const exs = [
      { equipment_id: "cable", category_id: "B", category_sort: 2 },
      { equipment_id: "cable", category_id: "A", category_sort: 1 },
      { equipment_id: "cable", category_id: "B", category_sort: 2 },
      { equipment_id: "bar", category_id: "A", category_sort: 1 },
    ];
    expect(groupEquipmentByCategory(eq, exs).map((g) => [g.categoryId, g.items.map((q) => q.id)])).toEqual([
      ["A", ["bar"]],
      ["B", ["cable"]],
      [null, ["mat"]],
    ]);
  });
});
