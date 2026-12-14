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
  updateMaterial: (id: number, data: Partial<Material>) => Promise<void>;
  addRecipe: (recipe: Recipe) => Promise<number>;
  deleteRecipe: (id: number) => Promise<void>;
  addAdditionalCost: (cost: AdditionalCost) => Promise<number>;
  updateAdditionalCost: (
    id: number,
    data: Partial<AdditionalCost>,
  ) => Promise<void>;
  deleteAdditionalCost: (id: number) => Promise<void>;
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

  updateMaterial: async (id, data) => {
    await costingRepository.materials.update(id, data);
    await get().fetchAll();
  },

  addRecipe: async (recipe) => {
    const id = await costingRepository.recipes.add(recipe);
    await get().fetchAll();
    return id;
  },

  deleteRecipe: async (id) => {
    await costingRepository.recipes.delete(id);
    await get().fetchAll();
  },

  addAdditionalCost: async (cost) => {
    const id = await costingRepository.additionalCosts.add(cost);
    await get().fetchAll();
    return id;
  },

  updateAdditionalCost: async (id, data) => {
    await costingRepository.additionalCosts.update(id, data);
    await get().fetchAll();
  },

  deleteAdditionalCost: async (id) => {
    await costingRepository.additionalCosts.delete(id);
    await get().fetchAll();
  },
}));
