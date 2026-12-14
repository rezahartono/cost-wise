import { create } from "zustand";
import { costingRepository } from "@/repositories/costing.repository";
import type { AdditionalCost, Material, Recipe } from "@/models/costing.model";

interface CostingState {
  materials: Material[];
  recipes: Recipe[];
  additionalCosts: AdditionalCost[];
  isLoading: boolean;
  fetchAll: () => Promise<void>;
  addMaterial: (material: Material) => Promise<number>;
  addRecipe: (recipe: Recipe) => Promise<number>;
  addAdditionalCost: (cost: AdditionalCost) => Promise<number>;
}

export const useCostingStore = create<CostingState>((set, get) => ({
  materials: [],
  recipes: [],
  additionalCosts: [],
  isLoading: false,

  fetchAll: async () => {
    set({ isLoading: true });
    const [materials, recipes, additionalCosts] = await Promise.all([
      costingRepository.materials.getAll(),
      costingRepository.recipes.getAll(),
      costingRepository.additionalCosts.getAll(),
    ]);
    set({ materials, recipes, additionalCosts, isLoading: false });
  },

  addMaterial: async (material) => {
    const id = await costingRepository.materials.add(material);
    await get().fetchAll();
    return id;
  },

  addRecipe: async (recipe) => {
    const id = await costingRepository.recipes.add(recipe);
    await get().fetchAll();
    return id;
  },

  addAdditionalCost: async (cost) => {
    const id = await costingRepository.additionalCosts.add(cost);
    await get().fetchAll();
    return id;
  },
}));
