export interface Product {
  id: number;
  name: string;
  satuan: string;
  outputQuantity: number;
  marketPrice?: number;
  initialCapital?: number;
  dailySalesEstimate?: number;
}
