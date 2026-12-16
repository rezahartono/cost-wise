import type { AdditionalCost, Material, Recipe } from "@/models/costing.model";
import type { Product } from "@/models/product.model";
import { Dexie, type EntityTable } from "dexie";

export class Database extends Dexie {
  products!: EntityTable<Product>;
  materials!: EntityTable<Material>;
  recipes!: EntityTable<Recipe>;
  additionalCosts!: EntityTable<AdditionalCost>;

  constructor() {
    super("CostWiseDatabase");
    this.version(1).stores({
      products: "++id, name, satuan",
    });
    this.version(2).stores({
      products: "++id, name, satuan, outputQuantity",
      materials: "++id, name, unit, pricePerUnit",
      recipes: "++id, productId, materialId, quantity",
      additionalCosts: "++id, productId, name, amount",
    });
    this.version(3).stores({
      products:
        "++id, name, satuan, outputQuantity, marketPrice, initialCapital, dailySalesEstimate",
      materials: "++id, name, unit, pricePerUnit",
      recipes: "++id, productId, materialId, quantity",
      additionalCosts: "++id, productId, name, amount",
    });
    this.version(4)
      .stores({
        products:
          "++id, name, satuan, outputQuantity, marketPrice, initialCapital, dailySalesEstimate",
        materials: "++id, name, unit, pricePerUnit",
        recipes: "++id, productId, materialId, quantity",
        additionalCosts: "++id, productId, name, amount, category",
      })
      .upgrade((transaction) =>
        transaction
          .table("additionalCosts")
          .toCollection()
          .modify((cost: AdditionalCost) => {
            if (!cost.category) cost.category = "perBatch";
          }),
      );
  }
}

export const db = new Database();
