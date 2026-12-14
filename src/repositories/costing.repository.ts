import { db } from "@/shared/utils/database";
import type { AdditionalCost, Material, Recipe } from "@/models/costing.model";

export const costingRepository = {
  materials: {
    getAll: (): Promise<Material[]> => db.materials.toArray(),
    add: (material: Material): Promise<number> => db.materials.add(material),
  },
  recipes: {
    getAll: (): Promise<Recipe[]> => db.recipes.toArray(),
    add: (recipe: Recipe): Promise<number> => db.recipes.add(recipe),
  },
  additionalCosts: {
    getAll: (): Promise<AdditionalCost[]> => db.additionalCosts.toArray(),
    add: (cost: AdditionalCost): Promise<number> =>
      db.additionalCosts.add(cost),
  },
};
