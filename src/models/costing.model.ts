export interface Material {
  id: number;
  name: string;
  unit: string;
  pricePerUnit: number;
}

export interface Recipe {
  id: number;
  productId: number;
  materialId: number;
  quantity: number;
}

export type AdditionalCostCategory = "initial" | "perBatch";

export interface AdditionalCost {
  id: number;
  productId: number;
  name: string;
  amount: number;
  category: AdditionalCostCategory;
}
