import * as XLSX from "xlsx";
import {
  dataRepository,
  type CostWiseData,
} from "@/repositories/data.repository";
import type { AdditionalCostCategory } from "@/models/costing.model";

const SHEETS = {
  products: "Products",
  materials: "Materials",
  recipes: "Recipes",
  additionalCosts: "Additional Costs",
} as const;

const isString = (value: unknown): value is string => typeof value === "string";

function readSheet(
  workbook: XLSX.WorkBook,
  name: string,
): Record<string, unknown>[] {
  const sheet = workbook.Sheets[name];
  if (!sheet) {
    throw new Error(`Sheet "${name}" tidak ditemukan.`);
  }
  return XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: "",
  });
}

function parseNumber(value: unknown, field: string): number {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed)) {
    throw new Error(`Nilai "${field}" harus berupa angka.`);
  }
  return parsed;
}

function parseOptionalNumber(value: unknown): number {
  if (value === "" || value === null || value === undefined) {
    return 0;
  }
  return parseNumber(value, "Optional product number");
}

function parseString(value: unknown, field: string): string {
  if (!isString(value) || value.trim() === "") {
    throw new Error(`Nilai "${field}" wajib diisi.`);
  }
  return value.trim();
}

function parseAdditionalCostCategory(value: unknown): AdditionalCostCategory {
  if (value === "" || value === undefined || value === null || value === "perBatch") {
    return "perBatch";
  }
  if (value === "initial") {
    return "initial";
  }
  throw new Error('Nilai "category" biaya tambahan tidak valid.');
}

const createWorkbook = (rowsBySheet: Record<string, unknown[][]>) => {
  const workbook = XLSX.utils.book_new();
  Object.entries(rowsBySheet).forEach(([name, rows]) => {
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(rows), name);
  });
  return workbook;
};

export const excelService = {
  async exportData(): Promise<ArrayBuffer> {
    const data = await dataRepository.exportData();
    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.json_to_sheet(data.products),
      SHEETS.products,
    );
    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.json_to_sheet(data.materials),
      SHEETS.materials,
    );
    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.json_to_sheet(data.recipes),
      SHEETS.recipes,
    );
    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.json_to_sheet(data.additionalCosts),
      SHEETS.additionalCosts,
    );

    return XLSX.write(workbook, {
      bookType: "xlsx",
      type: "array",
    });
  },

  async exportTemplate(): Promise<ArrayBuffer> {
    const workbook = createWorkbook({
      [SHEETS.products]: [["id", "name", "satuan", "outputQuantity", "marketPrice", "initialCapital", "dailySalesEstimate"]],
      [SHEETS.materials]: [["id", "name", "unit", "pricePerUnit"]],
      [SHEETS.recipes]: [["id", "productId", "materialId", "quantity"]],
      [SHEETS.additionalCosts]: [["id", "productId", "name", "amount", "category"]],
    });

    return XLSX.write(workbook, {
      bookType: "xlsx",
      type: "array",
    });
  },

  async importData(buffer: ArrayBuffer): Promise<void> {
    let workbook: XLSX.WorkBook;
    try {
      workbook = XLSX.read(buffer, { type: "array" });
    } catch {
      throw new Error("File Excel tidak valid.");
    }

    const productRows = readSheet(workbook, SHEETS.products);
    const materialRows = readSheet(workbook, SHEETS.materials);
    const recipeRows = readSheet(workbook, SHEETS.recipes);
    const additionalCostRows = readSheet(workbook, SHEETS.additionalCosts);

    const products = productRows.map((row) => ({
      id: parseNumber(row.id, "Product id"),
      name: parseString(row.name, "Product name"),
      satuan: parseString(row.satuan, "Product satuan"),
      outputQuantity: parseNumber(row.outputQuantity, "Product outputQuantity"),
      marketPrice: parseOptionalNumber(row.marketPrice),
      initialCapital: parseOptionalNumber(row.initialCapital),
      dailySalesEstimate: parseOptionalNumber(row.dailySalesEstimate),
    }));

    const materials = materialRows.map((row) => ({
      id: parseNumber(row.id, "Material id"),
      name: parseString(row.name, "Material name"),
      unit: parseString(row.unit, "Material unit"),
      pricePerUnit: parseNumber(row.pricePerUnit, "Material pricePerUnit"),
    }));

    const recipes = recipeRows.map((row) => ({
      id: parseNumber(row.id, "Recipe id"),
      productId: parseNumber(row.productId, "Recipe productId"),
      materialId: parseNumber(row.materialId, "Recipe materialId"),
      quantity: parseNumber(row.quantity, "Recipe quantity"),
    }));

    const additionalCosts = additionalCostRows.map((row) => ({
      id: parseNumber(row.id, "Additional cost id"),
      productId: parseNumber(row.productId, "Additional cost productId"),
      name: parseString(row.name, "Additional cost name"),
      amount: parseNumber(row.amount, "Additional cost amount"),
      category: parseAdditionalCostCategory(row.category),
    }));

    const productIds = new Set(products.map((item) => item.id));
    const materialIds = new Set(materials.map((item) => item.id));

    if (
      recipes.some(
        (recipe) =>
          !productIds.has(recipe.productId) ||
          !materialIds.has(recipe.materialId),
      )
    ) {
      throw new Error(
        "Resep memiliki productId atau materialId yang tidak valid.",
      );
    }

    if (additionalCosts.some((cost) => !productIds.has(cost.productId))) {
      throw new Error("Biaya tambahan memiliki productId yang tidak valid.");
    }

    const data: CostWiseData = {
      version: 1,
      exportedAt: new Date().toISOString(),
      products,
      materials,
      recipes,
      additionalCosts,
    };

    await dataRepository.importData(data);
  },
};
