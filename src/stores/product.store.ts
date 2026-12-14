import { create } from "zustand";
import { productRepository } from "@/repositories/product.repository";
import type { Product } from "@/models/product.model";

interface ProductState {
  products: Product[];
  isLoading: boolean;
  fetchProducts: () => Promise<void>;
  isEmpty: () => Promise<boolean>;
  addProduct: (product: Product) => Promise<number>;
  updateProduct: (id: number, product: Partial<Product>) => Promise<void>;
  deleteProduct: (id: number) => Promise<void>;
}

export const useProductStore = create<ProductState>((set, get) => ({
  products: [],
  isLoading: false,

  fetchProducts: async () => {
    set({ isLoading: true });
    const products = await productRepository.getAll();
    set({ products, isLoading: false });
  },

  isEmpty: async () => {
    const count = await productRepository.count();
    return count === 0;
  },

  addProduct: async (product) => {
    const id = await productRepository.add(product);
    await get().fetchProducts();
    return id;
  },

  updateProduct: async (id, data) => {
    await productRepository.update(id, data);
    await get().fetchProducts();
  },

  deleteProduct: async (id) => {
    await productRepository.delete(id);
    await get().fetchProducts();
  },
}));
