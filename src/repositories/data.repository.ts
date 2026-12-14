import { db } from "@/shared/utils/database";
import type { AdditionalCost, Material, Recipe } from "@/models/costing.model";
import type { Product } from "@/models/product.model";

export interface CostWiseData {
  version: 1;
  exportedAt: string;
  products: Product[];
  materials: Material[];
  recipes: Recipe[];
  additionalCosts: AdditionalCost[];
}

export const dataRepository = {
  async exportData(): Promise<CostWiseData> {
    const [products, materials, recipes, additionalCosts] = await Promise.all([
      db.products.toArray(),
      db.materials.toArray(),
      db.recipes.toArray(),
      db.additionalCosts.toArray(),
    ]);

    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      products,
      materials,
      recipes,
      additionalCosts,
    };
  },

  async importData(data: CostWiseData): Promise<void> {
    await db.transaction(
      "rw",
      "products",
      "materials",
      "recipes",
      "additionalCosts",
      async () => {
        await db.products.clear();
        await db.materials.clear();
        await db.recipes.clear();
        await db.additionalCosts.clear();

        await db.products.bulkAdd(data.products);
        await db.materials.bulkAdd(data.materials);
        await db.recipes.bulkAdd(data.recipes);
        await db.additionalCosts.bulkAdd(data.additionalCosts);
      },
    );
  },
};
