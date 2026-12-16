import {
  dataRepository,
  type CostWiseData,
} from "@/repositories/data.repository";

const isNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

const isString = (value: unknown): value is string => typeof value === "string";

function isProduct(value: unknown): boolean {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  return (
    isNumber(item.id) &&
    isString(item.name) &&
    isString(item.satuan) &&
    isNumber(item.outputQuantity)
  );
}

function isMaterial(value: unknown): boolean {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  return (
    isNumber(item.id) &&
    isString(item.name) &&
    isString(item.unit) &&
    isNumber(item.pricePerUnit)
  );
}

function isRecipe(value: unknown): boolean {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  return (
    isNumber(item.id) &&
    isNumber(item.productId) &&
    isNumber(item.materialId) &&
    isNumber(item.quantity)
  );
}

function isAdditionalCost(value: unknown): boolean {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  return (
    isNumber(item.id) &&
    isNumber(item.productId) &&
    isString(item.name) &&
    isNumber(item.amount) &&
    (item.category === undefined ||
      item.category === "initial" ||
      item.category === "perBatch")
  );
}

function parseData(value: unknown): CostWiseData {
  if (!value || typeof value !== "object") {
    throw new Error("File JSON tidak valid.");
  }

  const data = value as Record<string, unknown>;
  if (
    data.version !== 1 ||
    !Array.isArray(data.products) ||
    !Array.isArray(data.materials) ||
    !Array.isArray(data.recipes) ||
    !Array.isArray(data.additionalCosts)
  ) {
    throw new Error("Format backup Cost Wise tidak didukung.");
  }

  if (
    !data.products.every(isProduct) ||
    !data.materials.every(isMaterial) ||
    !data.recipes.every(isRecipe) ||
    !data.additionalCosts.every(isAdditionalCost)
  ) {
    throw new Error("Data backup memiliki struktur yang tidak valid.");
  }

  const additionalCosts = (data.additionalCosts as Record<string, unknown>[]).map(
    (item) => ({
      ...item,
      category: item.category ?? "perBatch",
    }),
  );

  return {
    ...data,
    additionalCosts,
  } as unknown as CostWiseData;
}

export const dataService = {
  async exportData(): Promise<string> {
    const data = await dataRepository.exportData();
    return JSON.stringify(data, null, 2);
  },

  async importData(json: string): Promise<void> {
    let parsed: unknown;
    try {
      parsed = JSON.parse(json);
    } catch {
      throw new Error("File bukan JSON yang valid.");
    }

    await dataRepository.importData(parseData(parsed));
  },
};
