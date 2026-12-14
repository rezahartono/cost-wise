import { create } from "zustand";

interface OnboardingState {
  steps: { id: string; title: string }[];
  currentStep: number;
  totalSteps: number;
  productId: number | null;
  nextStep: () => void;
  prevStep: () => void;
  goToStep: (step: number) => void;
  setProductId: (id: number) => void;
  reset: () => void;
}

const onboardingSteps = [
  { id: "add_product", title: "Buat Produk" },
  { id: "add_materials", title: "Tambah Bahan Baku" },
  { id: "add_recipes", title: "Buat Resep" },
  { id: "add_additional_costs", title: "Biaya Tambahan" },
  { id: "finish", title: "Selesai" },
];

export const useOnboardingStore = create<OnboardingState>((set) => ({
  steps: onboardingSteps,
  currentStep: 1,
  totalSteps: onboardingSteps.length,
  productId: null,

  nextStep: () =>
    set((state) => ({
      currentStep: Math.min(state.currentStep + 1, state.totalSteps),
    })),

  prevStep: () =>
    set((state) => ({
      currentStep: Math.max(1, state.currentStep - 1),
    })),

  goToStep: (step: number) =>
    set({
      currentStep: Math.max(1, Math.min(step, onboardingSteps.length)),
    }),

  setProductId: (id: number) => set({ productId: id }),
  reset: () => set({ currentStep: 1, productId: null }),
}));
