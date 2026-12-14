import { db } from "@/shared/utils/database";
import type { AdditionalCost, Material, Recipe } from "@/models/costing.model";

export const costingRepository = {
  materials: {
    getAll: (): Promise<Material[]> => db.materials.toArray(),
    add: (material: Material): Promise<number> => db.materials.add(material),
    update: (id: number, data: Partial<Material>): Promise<number> =>
      db.materials.update(id as never, data),
  },
  recipes: {
    getAll: (): Promise<Recipe[]> => db.recipes.toArray(),
    add: (recipe: Recipe): Promise<number> => db.recipes.add(recipe),
    delete: (id: number): Promise<void> => db.recipes.delete(id as never),
  },
  additionalCosts: {
    getAll: (): Promise<AdditionalCost[]> => db.additionalCosts.toArray(),
    add: (cost: AdditionalCost): Promise<number> =>
      db.additionalCosts.add(cost),
    update: (id: number, data: Partial<AdditionalCost>): Promise<number> =>
      db.additionalCosts.update(id as never, data),
    delete: (id: number): Promise<void> =>
      db.additionalCosts.delete(id as never),
  },
};
