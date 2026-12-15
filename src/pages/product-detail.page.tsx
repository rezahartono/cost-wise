import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router";
import {
    ArrowLeft,
    Calculator,
    CircleDollarSign,
    Package,
    ReceiptText,
    TrendingUp,
} from "lucide-react";
import { useProductStore } from "@/stores/product.store";
import { useCostingStore } from "@/stores/costing.store";
import { Button } from "@/components/ui/button";
import { calculateProductEconomics } from "@/lib/costing";

const formatCurrency = (value: number) =>
    new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0,
    }).format(value);

export default function ProductDetail() {
    const navigate = useNavigate();
    const { id } = useParams();
    const productId = Number(id);
    const products = useProductStore((state) => state.products);
    const fetchProducts = useProductStore((state) => state.fetchProducts);
    const {
        materials,
        recipes,
        additionalCosts,
        fetchAll,
    } = useCostingStore();
    const [marginPercent, setMarginPercent] = useState(30);

    useEffect(() => {
        void fetchProducts();
        void fetchAll();
    }, [fetchAll, fetchProducts]);

    const product = products.find((item) => item.id === productId);
    const productRecipes = useMemo(
        () => recipes.filter((recipe) => recipe.productId === productId),
        [productId, recipes],
    );
    const productCosts = useMemo(
        () => additionalCosts.filter((cost) => cost.productId === productId),
        [additionalCosts, productId],
    );

    const materialCost = productRecipes.reduce((total, recipe) => {
        const material = materials.find((item) => item.id === recipe.materialId);
        return total + (material?.pricePerUnit ?? 0) * recipe.quantity;
    }, 0);
    const additionalCost = productCosts.reduce(
        (total, cost) => total + cost.amount,
        0,
    );
    const totalCost = materialCost + additionalCost;
    const hpp = product?.outputQuantity
        ? totalCost / product.outputQuantity
        : 0;
    const economics = calculateProductEconomics({
        hpp,
        marginPercent,
        initialCapital: product?.initialCapital,
        dailySalesEstimate: product?.dailySalesEstimate,
    });

    if (!product) {
        return (
            <div className="min-h-screen bg-slate-50 px-4 py-10">
                <div className="mx-auto max-w-3xl rounded-xl border border-slate-200 bg-white p-10 text-center">
                    <Package className="mx-auto size-10 text-slate-300" />
                    <h1 className="mt-3 text-xl font-bold text-slate-900">Produk tidak ditemukan</h1>
                    <p className="mt-1 text-sm text-slate-500">Produk mungkin sudah dihapus.</p>
                    <Button className="mt-5" onClick={() => navigate("/products")}>
                        Kembali ke Produk
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-50 px-4 py-6 sm:px-8 sm:py-10">
            <div className="mx-auto max-w-5xl">
                <button
                    type="button"
                    onClick={() => navigate("/products")}
                    className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-slate-900"
                >
                    <ArrowLeft className="size-4" />
                    Kembali ke Produk
                </button>

                <header className="mb-8 rounded-xl border border-slate-200 bg-white p-5 sm:p-7">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                            <span className="text-sm font-semibold text-blue-600">Detail Produk</span>
                            <h1 className="mt-1 break-words text-2xl font-bold text-slate-900 sm:text-3xl">{product.name}</h1>
                            <p className="mt-2 text-sm text-slate-500">
                                Produksi {product.outputQuantity} {product.satuan} per batch
                            </p>
                        </div>
                        <div className="rounded-xl bg-blue-50 px-5 py-4 text-left sm:text-right">
                            <span className="text-xs font-medium text-blue-600">HPP per {product.satuan}</span>
                            <p className="mt-1 text-2xl font-bold text-blue-700">{formatCurrency(hpp)}</p>
                        </div>
                    </div>
                </header>

                <section className="mb-6 grid gap-4 sm:grid-cols-3">
                    <div className="rounded-xl border border-slate-200 bg-white p-5">
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-slate-500">Biaya Bahan</span>
                            <ReceiptText className="size-5 text-amber-500" />
                        </div>
                        <p className="mt-3 text-xl font-bold text-slate-900">{formatCurrency(materialCost)}</p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-5">
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-slate-500">Biaya Tambahan</span>
                            <CircleDollarSign className="size-5 text-emerald-500" />
                        </div>
                        <p className="mt-3 text-xl font-bold text-slate-900">{formatCurrency(additionalCost)}</p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-5">
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-slate-500">Total Biaya Produksi</span>
                            <Calculator className="size-5 text-blue-500" />
                        </div>
                        <p className="mt-3 text-xl font-bold text-slate-900">{formatCurrency(totalCost)}</p>
                    </div>
                </section>

                <section className="mb-6 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                        <div>
                            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-600">
                                <TrendingUp className="size-4" />
                                Rekomendasi Harga Jual
                            </div>
                            <p className="mt-1 text-sm text-slate-500">
                                HPP sudah termasuk biaya tambahan. Margin dihitung dari harga jual.
                            </p>
                        </div>
                        <label className="text-sm font-medium text-slate-700">
                            Margin Target
                            <div className="mt-1.5 flex items-center rounded-lg border border-slate-200 bg-white px-3 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20">
                                <input
                                    type="number"
                                    min="0"
                                    max="90"
                                    value={marginPercent}
                                    onChange={(event) => setMarginPercent(Number(event.target.value))}
                                    className="w-20 bg-transparent py-2 text-sm outline-none"
                                />
                                <span className="text-sm text-slate-500">%</span>
                            </div>
                        </label>
                    </div>

                    <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        <div className="rounded-lg bg-slate-50 p-4">
                            <span className="text-xs text-slate-500">HPP per {product.satuan}</span>
                            <p className="mt-1 text-lg font-bold text-slate-900">{formatCurrency(hpp)}</p>
                        </div>
                        <div className="rounded-lg bg-emerald-50 p-4">
                            <span className="text-xs text-emerald-600">Harga Jual Rekomendasi</span>
                            <p className="mt-1 text-lg font-bold text-emerald-700">{formatCurrency(economics.recommendedPrice)}</p>
                        </div>
                        <div className="rounded-lg bg-blue-50 p-4">
                            <span className="text-xs text-blue-600">Estimasi Laba per {product.satuan}</span>
                            <p className="mt-1 text-lg font-bold text-blue-700">{formatCurrency(economics.profitPerUnit)}</p>
                        </div>
                        <div className="rounded-lg bg-amber-50 p-4">
                            <span className="text-xs text-amber-600">Harga Pasaran (patokan)</span>
                            <p className="mt-1 text-lg font-bold text-amber-700">{formatCurrency(product.marketPrice ?? 0)}</p>
                        </div>
                    </div>
                </section>

                <section className="mb-6 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
                    <h2 className="text-lg font-semibold text-slate-900">Estimasi Modal Balik & Untung</h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Berdasarkan modal awal dan perkiraan penjualan {product.dailySalesEstimate ?? 0} {product.satuan} per hari.
                    </p>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        <div className="rounded-lg bg-slate-50 p-4">
                            <span className="text-xs text-slate-500">Modal Awal</span>
                            <p className="mt-1 text-lg font-bold text-slate-900">{formatCurrency(product.initialCapital ?? 0)}</p>
                        </div>
                        <div className="rounded-lg bg-blue-50 p-4">
                            <span className="text-xs text-blue-600">Estimasi Modal Balik</span>
                            <p className="mt-1 text-lg font-bold text-blue-700">
                                {economics.breakEvenDays === null ? "Belum cukup data" : `Hari ke-${economics.breakEvenDays}`}
                            </p>
                        </div>
                        <div className="rounded-lg bg-emerald-50 p-4">
                            <span className="text-xs text-emerald-600">Laba Setelah Modal / Hari</span>
                            <p className="mt-1 text-lg font-bold text-emerald-700">{formatCurrency(economics.profitAfterCapitalDay)}</p>
                        </div>
                        <div className="rounded-lg bg-emerald-50 p-4">
                            <span className="text-xs text-emerald-600">Laba Setelah Modal / Minggu</span>
                            <p className="mt-1 text-lg font-bold text-emerald-700">{formatCurrency(economics.profitAfterCapitalWeek)}</p>
                        </div>
                        <div className="rounded-lg bg-emerald-50 p-4 sm:col-span-2 lg:col-span-1">
                            <span className="text-xs text-emerald-600">Laba Setelah Modal / Bulan</span>
                            <p className="mt-1 text-lg font-bold text-emerald-700">{formatCurrency(economics.profitAfterCapitalMonth)}</p>
                        </div>
                    </div>
                </section>

                <div className="grid gap-6 lg:grid-cols-2">
                    <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
                        <h2 className="mb-4 text-lg font-semibold text-slate-900">Resep Bahan</h2>
                        {productRecipes.length === 0 ? (
                            <p className="text-sm text-slate-500">Belum ada bahan dalam resep.</p>
                        ) : (
                            <div className="space-y-3">
                                {productRecipes.map((recipe) => {
                                    const material = materials.find((item) => item.id === recipe.materialId);
                                    const cost = (material?.pricePerUnit ?? 0) * recipe.quantity;
                                    return (
                                        <div key={recipe.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3">
                                            <div>
                                                <p className="font-medium text-slate-800">{material?.name ?? "Bahan tidak ditemukan"}</p>
                                                <p className="text-xs text-slate-500">{recipe.quantity} {material?.unit}</p>
                                            </div>
                                            <span className="font-semibold text-slate-700">{formatCurrency(cost)}</span>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </section>

                    <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
                        <h2 className="mb-4 text-lg font-semibold text-slate-900">Biaya Tambahan</h2>
                        {productCosts.length === 0 ? (
                            <p className="text-sm text-slate-500">Belum ada biaya tambahan.</p>
                        ) : (
                            <div className="space-y-3">
                                {productCosts.map((cost) => (
                                    <div key={cost.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3">
                                        <span className="font-medium text-slate-800">{cost.name}</span>
                                        <span className="font-semibold text-slate-700">{formatCurrency(cost.amount)}</span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>
                </div>
            </div>
        </div>
    );
}
