import { useEffect, useMemo } from "react";
import { useNavigate } from "react-router";
import {
    Calculator,
    DatabaseBackup,
    Package,
    Plus,
    ReceiptText,
    Sparkles,
} from "lucide-react";
import { useProductStore } from "@/stores/product.store";
import { useCostingStore } from "@/stores/costing.store";
import { useOnboardingStore } from "@/stores/onboarding.store";
import { Button } from "@/components/ui/button";
import {
    calculateProductEconomics,
    calculateHpp,
    DEFAULT_MARKUP_PERCENT,
} from "@/lib/costing";

const formatCurrency = (value: number) =>
    new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0,
    }).format(value);

export default function Dashboard() {
    const navigate = useNavigate();
    const products = useProductStore((state) => state.products);
    const productLoading = useProductStore((state) => state.isLoading);
    const fetchProducts = useProductStore((state) => state.fetchProducts);
    const {
        materials,
        recipes,
        additionalCosts,
        isLoading: costingLoading,
        fetchAll,
    } = useCostingStore();
    const resetOnboarding = useOnboardingStore((state) => state.reset);

    useEffect(() => {
        void fetchProducts();
        void fetchAll();
    }, [fetchAll, fetchProducts]);

    const summaries = useMemo(
        () =>
            products.map((product) => {
                const productRecipes = recipes.filter(
                    (recipe) => recipe.productId === product.id,
                );
                const productCosts = additionalCosts.filter(
                    (cost) => cost.productId === product.id,
                );
                const productInitialCosts = productCosts.filter(
                    (cost) => cost.category === "initial",
                );
                const productBatchCosts = productCosts.filter(
                    (cost) => cost.category !== "initial",
                );
                const materialCost = productRecipes.reduce((total, recipe) => {
                    const material = materials.find(
                        (item) => item.id === recipe.materialId,
                    );
                    return total + (material?.pricePerUnit ?? 0) * recipe.quantity;
                }, 0);
                const additionalCost = productBatchCosts.reduce(
                    (total, cost) => total + cost.amount,
                    0,
                );
                const initialAdditionalCost = productInitialCosts.reduce(
                    (total, cost) => total + cost.amount,
                    0,
                );
                const hpp = calculateHpp(
                    materialCost + additionalCost,
                    product.dailySalesEstimate ?? 0,
                );
                const economics = calculateProductEconomics({
                    hpp: hpp ?? 0,
                    outputQuantity: product.outputQuantity,
                    markupPercent: DEFAULT_MARKUP_PERCENT,
                    marketPrice: product.marketPrice,
                });

                return {
                    product,
                    materialCost,
                    additionalCost,
                    initialAdditionalCost,
                    hpp,
                    economics,
                    recipeCount: productRecipes.length,
                    costCount: productBatchCosts.length,
                    initialCostCount: productInitialCosts.length,
                };
            }),
        [additionalCosts, materials, products, recipes],
    );

    const validHpps = summaries
        .map((item) => item.hpp)
        .filter((hpp): hpp is number => hpp !== null);
    const averageHpp = validHpps.length
        ? validHpps.reduce((total, hpp) => total + hpp, 0) / validHpps.length
        : null;
    const isLoading = productLoading || costingLoading;

    const handleAddProduct = () => {
        resetOnboarding();
        navigate("/onboarding");
    };

    return (
        <div className="min-h-screen bg-slate-50 px-4 py-6 sm:px-8 sm:py-10">
            <div className="mx-auto max-w-5xl">
                <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-blue-600">
                            <Sparkles className="size-4" />
                            Cost Wise
                        </div>
                        <h1 className="text-3xl font-bold text-slate-900">Dashboard HPP</h1>
                        <p className="mt-1 text-sm text-slate-500">
                            Ringkasan biaya dan Harga Pokok Produksi produk Anda.
                        </p>
                    </div>
                    <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
                        <Button variant="outline" className="w-full sm:w-auto" onClick={() => navigate("/backup")}>
                            <DatabaseBackup className="size-4" />
                            Backup
                        </Button>
                        <Button variant="outline" className="w-full sm:w-auto" onClick={() => navigate("/products")}>
                            <Package className="size-4" />
                            Menu Produk
                        </Button>
                        <Button className="w-full sm:w-auto" onClick={handleAddProduct}>
                            <Plus className="size-4" />
                            Tambah Produk
                        </Button>
                    </div>
                </header>

                <section className="mb-8 grid gap-3 sm:grid-cols-3">
                    <div className="rounded-xl border border-slate-200 bg-white p-5">
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-slate-500">Total Produk</span>
                            <Package className="size-5 text-blue-500" />
                        </div>
                        <p className="mt-3 text-3xl font-bold text-slate-900">{products.length}</p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-5">
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-slate-500">Rata-rata HPP</span>
                            <Calculator className="size-5 text-emerald-500" />
                        </div>
                        <p className="mt-3 text-2xl font-bold text-slate-900">
                            {averageHpp === null
                                ? "Belum tersedia"
                                : formatCurrency(averageHpp)}
                        </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-5">
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-slate-500">Bahan Baku</span>
                            <ReceiptText className="size-5 text-amber-500" />
                        </div>
                        <p className="mt-3 text-3xl font-bold text-slate-900">{materials.length}</p>
                    </div>
                </section>

                {isLoading ? (
                    <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                        Memuat data...
                    </div>
                ) : summaries.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
                        <Package className="mx-auto size-10 text-slate-300" />
                        <h2 className="mt-3 font-semibold text-slate-800">Belum ada produk</h2>
                        <p className="mt-1 text-sm text-slate-500">
                            Mulai onboarding untuk menambahkan produk pertama Anda.
                        </p>
                        <Button className="mt-5" onClick={handleAddProduct}>
                            Mulai Onboarding
                        </Button>
                    </div>
                ) : (
                    <section className="space-y-4">
                        <h2 className="text-lg font-semibold text-slate-900">Produk Anda</h2>
                        {summaries.map(({ product, materialCost, additionalCost, initialAdditionalCost, hpp, economics, recipeCount, costCount, initialCostCount }) => (
                            <article
                                key={product.id}
                                className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
                            >
                                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                                    <div>
                                        <h3 className="text-xl font-bold text-slate-900">{product.name}</h3>
                                        <p className="mt-1 text-sm text-slate-500">
                                            Hasil produksi: {product.outputQuantity} {product.satuan}
                                        </p>
                                    </div>
                                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                        <div className="rounded-lg bg-blue-50 px-4 py-3 text-left sm:text-right">
                                            <span className="text-xs text-blue-600">HPP per {product.satuan}</span>
                                            <p className="text-xl font-bold text-blue-700">{hpp === null ? "Belum tersedia" : formatCurrency(hpp)}</p>
                                        </div>
                                        <div className="rounded-lg bg-emerald-50 px-4 py-3 text-left sm:text-right">
                                            <span className="text-xs text-emerald-600">Harga Jual Rekomendasi / Batch</span>
                                            {hpp === null ? (
                                                <p className="text-sm text-slate-600">Isi estimasi jual harian (&gt; 0) untuk menghitung.</p>
                                            ) : (
                                                <>
                                                    <p className="text-xl font-bold text-emerald-700">{formatCurrency(economics.recommendedPricePerBatch)}</p>
                                                    <p className="text-xs text-slate-500">{formatCurrency(economics.recommendedPrice)} per {product.satuan}</p>
                                                    <p className="text-xs text-emerald-700">
                                                        Tambahan {economics.recommendedMarkupPercent.toFixed(0)}% dari HPP
                                                    </p>
                                                    {(product.marketPrice ?? 0) > 0 && (
                                                        <p className="text-xs text-slate-500">
                                                            Pembanding pasar: {formatCurrency(product.marketPrice ?? 0)} / {product.satuan}
                                                            {economics.marketMarginPercent !== null && ` · margin pasar ${economics.marketMarginPercent.toFixed(1)}%`}
                                                        </p>
                                                    )}
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="mt-5 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-5">
                                    <div>
                                        <span className="text-xs text-slate-500">Biaya Bahan / Batch</span>
                                        <p className="mt-1 font-semibold text-slate-800">
                                            {formatCurrency(materialCost)}
                                        </p>
                                        <p className="text-xs text-slate-400">{recipeCount} bahan dalam resep</p>
                                    </div>
                                    <div>
                                        <span className="text-xs text-slate-500">Biaya Tambahan / Batch</span>
                                        <p className="mt-1 font-semibold text-slate-800">
                                            {formatCurrency(additionalCost)}
                                        </p>
                                        <p className="text-xs text-slate-400">{costCount} biaya tambahan</p>
                                    </div>
                                    <div>
                                        <span className="text-xs text-slate-500">Total Biaya / Batch</span>
                                        <p className="mt-1 font-semibold text-slate-800">
                                            {formatCurrency(materialCost + additionalCost)}
                                        </p>
                                    </div>
                                    <div>
                                        <span className="text-xs text-slate-500">Dana / Modal Awal</span>
                                        <p className="mt-1 font-semibold text-slate-800">
                                            {formatCurrency(product.initialCapital ?? 0)}
                                        </p>
                                    </div>
                                    <div>
                                        <span className="text-xs text-slate-500">Biaya Dana Awal (satu kali)</span>
                                        <p className="mt-1 font-semibold text-slate-800">
                                            {formatCurrency(initialAdditionalCost)}
                                        </p>
                                        <p className="text-xs text-slate-400">{initialCostCount} rincian · sudah termasuk dalam modal awal</p>
                                    </div>
                                </div>
                            </article>
                        ))}
                    </section>
                )}
            </div>
        </div>
    );
}