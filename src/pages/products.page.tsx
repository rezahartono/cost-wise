import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import {
    ArrowLeft,
    Download,
    Eye,
    Package,
    Pencil,
    Plus,
    Trash2,
    Upload,
    X,
} from "lucide-react";
import { useProductStore } from "@/stores/product.store";
import { useCostingStore } from "@/stores/costing.store";
import { excelService } from "@/services/excel.service";
import type { Product } from "@/models/product.model";
import type { AdditionalCostCategory } from "@/models/costing.model";
import { Button } from "@/components/ui/button";

const inputClass =
    "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20";

const formatCurrency = (value: number) =>
    new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0,
    }).format(value);

export default function Products() {
    const navigate = useNavigate();
    const products = useProductStore((state) => state.products);
    const isLoading = useProductStore((state) => state.isLoading);
    const fetchProducts = useProductStore((state) => state.fetchProducts);
    const addProduct = useProductStore((state) => state.addProduct);
    const updateProduct = useProductStore((state) => state.updateProduct);
    const deleteProduct = useProductStore((state) => state.deleteProduct);
    const {
        materials,
        recipes,
        additionalCosts,
        fetchAll,
        addMaterial,
        updateMaterial,
        addRecipe,
        deleteRecipe,
        addAdditionalCost,
        updateAdditionalCost,
        deleteAdditionalCost,
    } = useCostingStore();

    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [draft, setDraft] = useState({
        name: "",
        satuan: "pcs",
        outputQuantity: "1",
        marketPrice: "",
        initialCapital: "",
        dailySalesEstimate: "",
    });
    const [error, setError] = useState("");
    const [isSaving, setIsSaving] = useState(false);
    const [materialDraft, setMaterialDraft] = useState({
        name: "",
        unit: "gram",
        pricePerUnit: "",
    });
    const [editingMaterialId, setEditingMaterialId] = useState<number | null>(null);
    const [recipeMaterialId, setRecipeMaterialId] = useState<number | null>(null);
    const [recipeQuantity, setRecipeQuantity] = useState("1");
    const [costDraft, setCostDraft] = useState<{
        name: string;
        amount: string;
        category: AdditionalCostCategory;
    }>({ name: "", amount: "", category: "perBatch" });
    const [editingCostId, setEditingCostId] = useState<number | null>(null);
    const [isImporting, setIsImporting] = useState(false);
    const excelInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        void fetchProducts();
        void fetchAll();
    }, [fetchAll, fetchProducts]);

    const resetForm = () => {
        setDraft({
            name: "",
            satuan: "pcs",
            outputQuantity: "1",
            marketPrice: "",
            initialCapital: "",
            dailySalesEstimate: "",
        });
        setEditingId(null);
        setMaterialDraft({ name: "", unit: "gram", pricePerUnit: "" });
        setEditingMaterialId(null);
        setRecipeMaterialId(null);
        setRecipeQuantity("1");
        setCostDraft({ name: "", amount: "", category: "perBatch" });
        setEditingCostId(null);
        setError("");
        setIsFormOpen(false);
    };

    const handleOpenCreate = () => {
        resetForm();
        setIsFormOpen(true);
    };

    const handleEdit = (product: Product) => {
        setEditingId(product.id);
        setDraft({
            name: product.name,
            satuan: product.satuan,
            outputQuantity: String(product.outputQuantity),
            marketPrice: String(product.marketPrice ?? ""),
            initialCapital: String(product.initialCapital ?? ""),
            dailySalesEstimate: String(product.dailySalesEstimate ?? ""),
        });
        setError("");
        setIsFormOpen(true);
    };

    const currentRecipes = editingId === null
        ? []
        : recipes.filter((recipe) => recipe.productId === editingId);
    const currentCosts = editingId === null
        ? []
        : additionalCosts.filter((cost) => cost.productId === editingId);
    const currentInitialCosts = currentCosts.filter((cost) => cost.category === "initial");
    const currentBatchCosts = currentCosts.filter((cost) => cost.category !== "initial");

    const handleSaveMaterial = async () => {
        setError("");
        if (!materialDraft.name.trim() || Number(materialDraft.pricePerUnit) <= 0) {
            setError("Nama bahan dan harga per unit wajib diisi.");
            return;
        }
        setIsSaving(true);
        const data = {
            name: materialDraft.name.trim(),
            unit: materialDraft.unit.trim() || "unit",
            pricePerUnit: Number(materialDraft.pricePerUnit),
        };
        if (editingMaterialId === null) {
            await addMaterial({ id: Date.now(), ...data });
        } else {
            await updateMaterial(editingMaterialId, data);
        }
        setMaterialDraft({ name: "", unit: "gram", pricePerUnit: "" });
        setEditingMaterialId(null);
        setIsSaving(false);
    };

    const handleEditMaterial = (id: number) => {
        const material = materials.find((item) => item.id === id);
        if (!material) return;
        setEditingMaterialId(id);
        setMaterialDraft({
            name: material.name,
            unit: material.unit,
            pricePerUnit: String(material.pricePerUnit),
        });
    };

    const handleAddRecipe = async () => {
        setError("");
        if (editingId === null || recipeMaterialId === null || Number(recipeQuantity) <= 0) {
            setError("Pilih bahan dan jumlah resep wajib diisi.");
            return;
        }
        setIsSaving(true);
        await addRecipe({
            id: Date.now(),
            productId: editingId,
            materialId: recipeMaterialId,
            quantity: Number(recipeQuantity),
        });
        setRecipeQuantity("1");
        setIsSaving(false);
    };

    const handleSaveCost = async () => {
        setError("");
        if (editingId === null || !costDraft.name.trim() || Number(costDraft.amount) <= 0) {
            setError("Nama biaya dan jumlah wajib diisi.");
            return;
        }
        setIsSaving(true);
        const data = {
            name: costDraft.name.trim(),
            amount: Number(costDraft.amount),
            category: costDraft.category,
        };
        if (editingCostId === null) {
            await addAdditionalCost({ id: Date.now(), productId: editingId, ...data });
        } else {
            await updateAdditionalCost(editingCostId, data);
        }
        setCostDraft({ name: "", amount: "", category: "perBatch" });
        setEditingCostId(null);
        setIsSaving(false);
    };

    const handleEditCost = (id: number) => {
        const cost = additionalCosts.find((item) => item.id === id);
        if (!cost) return;
        setEditingCostId(id);
        setCostDraft({
            name: cost.name,
            amount: String(cost.amount),
            category: cost.category ?? "perBatch",
        });
    };

    const handleSubmit = async () => {
        setError("");
        if (
            !draft.name.trim() ||
            Number(draft.outputQuantity) <= 0 ||
            !Number.isFinite(Number(draft.dailySalesEstimate)) ||
            Number(draft.dailySalesEstimate) <= 0
        ) {
            setError("Nama produk, jumlah hasil, dan estimasi jual harian (> 0) wajib diisi.");
            return;
        }

        setIsSaving(true);
        const data = {
            name: draft.name.trim(),
            satuan: draft.satuan.trim() || "pcs",
            outputQuantity: Number(draft.outputQuantity),
            marketPrice: Number(draft.marketPrice) || 0,
            initialCapital: Number(draft.initialCapital) || 0,
            dailySalesEstimate: Number(draft.dailySalesEstimate) || 0,
        };

        if (editingId === null) {
            await addProduct({ id: Date.now(), ...data });
        } else {
            await updateProduct(editingId, data);
        }

        setIsSaving(false);
        resetForm();
    };

    const handleDelete = async (product: Product) => {
        const confirmed = window.confirm(
            `Hapus produk "${product.name}"? Resep dan biaya tambahan terkait juga akan dihapus.`,
        );
        if (confirmed) {
            await deleteProduct(product.id);
        }
    };

    const downloadFile = (blob: Blob, filename: string) => {
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = filename;
        link.style.display = "none";
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
    };

    const handleExcelExport = async () => {
        setError("");
        try {
            const buffer = await excelService.exportData();
            downloadFile(
                new Blob([buffer], {
                    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                }),
                `cost-wise-data-${new Date().toISOString().slice(0, 10)}.xlsx`,
            );
        } catch {
            setError("Gagal mengekspor Excel.");
        }
    };

    const handleExcelImport = async (file: File) => {
        setError("");
        const confirmed = window.confirm(
            "Import Excel akan mengganti seluruh data produk, bahan, resep, dan biaya tambahan saat ini. Lanjutkan?",
        );
        if (!confirmed) return;

        setIsImporting(true);
        try {
            await excelService.importData(await file.arrayBuffer());
            await Promise.all([fetchProducts(), fetchAll()]);
            resetForm();
        } catch (importError) {
            setError(
                importError instanceof Error
                    ? importError.message
                    : "Gagal mengimpor Excel.",
            );
        } finally {
            setIsImporting(false);
        }
    };

    const handleTemplateExport = async () => {
        setError("");
        try {
            const buffer = await excelService.exportTemplate();
            downloadFile(
                new Blob([buffer], {
                    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                }),
                "cost-wise-template.xlsx",
            );
        } catch {
            setError("Gagal mengunduh template Excel.");
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 px-4 py-6 sm:px-8 sm:py-10">
            <div className="mx-auto max-w-5xl">
                <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <button
                            type="button"
                            onClick={() => navigate("/dashboard")}
                            className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-slate-500 transition hover:text-slate-800"
                        >
                            <ArrowLeft className="size-4" />
                            Kembali ke Dashboard
                        </button>
                        <h1 className="text-3xl font-bold text-slate-900">Produk</h1>
                        <p className="mt-1 text-sm text-slate-500">
                            Kelola nama, satuan, dan jumlah hasil produksi.
                        </p>
                    </div>
                    <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
                        <Button variant="outline" className="w-full sm:w-auto" onClick={() => void handleExcelExport()}>
                            <Download className="size-4" />
                            Export Excel
                        </Button>
                        <Button
                            variant="outline"
                            className="w-full sm:w-auto"
                            onClick={() => excelInputRef.current?.click()}
                            disabled={isImporting}
                        >
                            <Upload className="size-4" />
                            Import Excel
                        </Button>
                        <input
                            ref={excelInputRef}
                            type="file"
                            accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
                            className="hidden"
                            onChange={(event) => {
                                const file = event.target.files?.[0];
                                if (file) void handleExcelImport(file);
                                event.target.value = "";
                            }}
                        />
                        <Button variant="outline" className="w-full sm:w-auto" onClick={() => void handleTemplateExport()}>
                            <Download className="size-4" />
                            Template Excel
                        </Button>
                        <Button className="col-span-2 w-full sm:col-span-1 sm:w-auto" onClick={handleOpenCreate}>
                            <Plus className="size-4" />
                            Tambah Produk
                        </Button>
                    </div>
                </header>

                {error && (
                    <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                        {error}
                    </p>
                )}

                {isFormOpen && (
                    <section className="mb-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                        <div className="mb-5 flex items-center justify-between">
                            <h2 className="text-lg font-semibold text-slate-900">
                                {editingId === null ? "Tambah Produk" : "Edit Produk"}
                            </h2>
                            <button
                                type="button"
                                onClick={resetForm}
                                className="rounded-full p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                                aria-label="Tutup form"
                            >
                                <X className="size-4" />
                            </button>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <label className="text-sm font-medium text-slate-700">
                                Nama Produk
                                <input
                                    className={`${inputClass} mt-1.5`}
                                    value={draft.name}
                                    onChange={(event) =>
                                        setDraft({ ...draft, name: event.target.value })
                                    }
                                    placeholder="Contoh: Kue Brownies"
                                />
                            </label>
                            <label className="text-sm font-medium text-slate-700">
                                Satuan
                                <input
                                    className={`${inputClass} mt-1.5`}
                                    value={draft.satuan}
                                    onChange={(event) =>
                                        setDraft({ ...draft, satuan: event.target.value })
                                    }
                                    placeholder="pcs"
                                />
                            </label>
                            <label className="text-sm font-medium text-slate-700">
                                Jumlah Hasil / Batch
                                <input
                                    type="number"
                                    min="1"
                                    className={`${inputClass} mt-1.5`}
                                    value={draft.outputQuantity}
                                    onChange={(event) =>
                                        setDraft({ ...draft, outputQuantity: event.target.value })
                                    }
                                />
                            </label>
                            <label className="text-sm font-medium text-slate-700">
                                Harga Pasaran per {draft.satuan}
                                <input
                                    type="number"
                                    min="0"
                                    className={`${inputClass} mt-1.5`}
                                    value={draft.marketPrice}
                                    onChange={(event) =>
                                        setDraft({ ...draft, marketPrice: event.target.value })
                                    }
                                    placeholder="Opsional"
                                />
                            </label>
                        </div>

                        <section className="mt-5 space-y-3 rounded-lg border border-amber-200 bg-amber-50/60 p-4">
                            <div>
                                <h3 className="font-semibold text-slate-900">Data Awal & Dana</h3>
                                <p className="mt-1 text-xs text-slate-500">
                                    Data ini terpisah dari biaya produksi per batch dan tidak masuk ke perhitungan HPP.
                                </p>
                            </div>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <label className="text-sm font-medium text-slate-700">
                                    Dana / Modal Awal
                                    <input
                                        type="number"
                                        min="0"
                                        className={`${inputClass} mt-1.5`}
                                        value={draft.initialCapital}
                                        onChange={(event) =>
                                            setDraft({ ...draft, initialCapital: event.target.value })
                                        }
                                        placeholder="Opsional"
                                    />
                                </label>
                                <label className="text-sm font-medium text-slate-700">
                                    Estimasi Jual / Hari (wajib, &gt; 0)
                                    <input
                                        type="number"
                                        min="0.01"
                                        step="any"
                                        required
                                        className={`${inputClass} mt-1.5`}
                                        value={draft.dailySalesEstimate}
                                        onChange={(event) =>
                                            setDraft({ ...draft, dailySalesEstimate: event.target.value })
                                        }
                                        placeholder="Contoh: 10"
                                    />
                                </label>
                            </div>
                        </section>

                        {editingId !== null && (
                            <div className="mt-6 grid gap-5 lg:grid-cols-2">
                                <section className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                                    <h3 className="font-semibold text-slate-900">Bahan Baku</h3>
                                    <p className="mt-1 text-xs text-slate-500">Edit bahan yang dipakai oleh produk.</p>
                                    <div className="mt-3 grid gap-2 sm:grid-cols-3">
                                        <input
                                            className={inputClass}
                                            value={materialDraft.name}
                                            onChange={(event) => setMaterialDraft({ ...materialDraft, name: event.target.value })}
                                            placeholder="Nama bahan"
                                        />
                                        <input
                                            className={inputClass}
                                            value={materialDraft.unit}
                                            onChange={(event) => setMaterialDraft({ ...materialDraft, unit: event.target.value })}
                                            placeholder="Satuan"
                                        />
                                        <input
                                            type="number"
                                            min="0"
                                            className={inputClass}
                                            value={materialDraft.pricePerUnit}
                                            onChange={(event) => setMaterialDraft({ ...materialDraft, pricePerUnit: event.target.value })}
                                            placeholder="Harga per unit"
                                        />
                                    </div>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        className="mt-3"
                                        onClick={handleSaveMaterial}
                                        disabled={isSaving}
                                    >
                                        {editingMaterialId === null ? "Tambah Bahan" : "Simpan Bahan"}
                                    </Button>
                                    <div className="mt-3 space-y-2">
                                        {materials.map((material) => (
                                            <div key={material.id} className="flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 text-sm">
                                                <div>
                                                    <p className="font-medium text-slate-800">{material.name}</p>
                                                    <p className="text-xs text-slate-500">{formatCurrency(material.pricePerUnit)} / {material.unit}</p>
                                                </div>
                                                <Button type="button" variant="ghost" size="sm" onClick={() => handleEditMaterial(material.id)}>
                                                    Edit
                                                </Button>
                                            </div>
                                        ))}
                                    </div>
                                </section>

                                <section className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                                    <h3 className="font-semibold text-slate-900">Resep Produk</h3>
                                    <p className="mt-1 text-xs text-slate-500">Pilih bahan dan jumlah yang digunakan untuk satu batch.</p>
                                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                                        <select
                                            className={inputClass}
                                            value={recipeMaterialId ?? ""}
                                            onChange={(event) => setRecipeMaterialId(Number(event.target.value))}
                                        >
                                            <option value="">Pilih bahan</option>
                                            {materials.map((material) => (
                                                <option key={material.id} value={material.id}>{material.name} ({material.unit})</option>
                                            ))}
                                        </select>
                                        <input
                                            type="number"
                                            min="0"
                                            className={inputClass}
                                            value={recipeQuantity}
                                            onChange={(event) => setRecipeQuantity(event.target.value)}
                                            placeholder="Jumlah digunakan"
                                        />
                                    </div>
                                    <Button type="button" variant="outline" className="mt-3" onClick={handleAddRecipe} disabled={isSaving}>
                                        Tambah ke Resep
                                    </Button>
                                    <div className="mt-3 space-y-2">
                                        {currentRecipes.map((recipe) => {
                                            const material = materials.find((item) => item.id === recipe.materialId);
                                            return (
                                                <div key={recipe.id} className="flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 text-sm">
                                                    <div>
                                                        <p className="font-medium text-slate-800">{material?.name ?? "Bahan"}</p>
                                                        <p className="text-xs text-slate-500">{recipe.quantity} {material?.unit}</p>
                                                    </div>
                                                    <Button type="button" variant="ghost" size="sm" onClick={() => void deleteRecipe(recipe.id)}>
                                                        Hapus
                                                    </Button>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </section>

                                <section className="rounded-xl border border-slate-200 bg-slate-50 p-4 lg:col-span-2">
                                    <h3 className="font-semibold text-slate-900">Biaya Tambahan</h3>
                                    <p className="mt-1 text-xs text-slate-500">Pisahkan biaya satu kali dari biaya yang berulang pada setiap batch.</p>
                                    <div className="mt-3 grid gap-2 sm:grid-cols-3">
                                        <select
                                            className={inputClass}
                                            value={costDraft.category}
                                            onChange={(event) =>
                                                setCostDraft({
                                                    ...costDraft,
                                                    category: event.target.value === "initial" ? "initial" : "perBatch",
                                                })
                                            }
                                        >
                                            <option value="initial">Dana Awal (satu kali)</option>
                                            <option value="perBatch">Biaya per Batch</option>
                                        </select>
                                        <input
                                            className={inputClass}
                                            value={costDraft.name}
                                            onChange={(event) => setCostDraft({ ...costDraft, name: event.target.value })}
                                            placeholder="Nama biaya"
                                        />
                                        <input
                                            type="number"
                                            min="0"
                                            className={inputClass}
                                            value={costDraft.amount}
                                            onChange={(event) => setCostDraft({ ...costDraft, amount: event.target.value })}
                                            placeholder={costDraft.category === "initial" ? "Jumlah biaya satu kali" : "Total biaya per batch"}
                                        />
                                    </div>
                                    <Button type="button" variant="outline" className="mt-3" onClick={handleSaveCost} disabled={isSaving}>
                                        {editingCostId === null ? "Tambah Biaya" : "Simpan Biaya"}
                                    </Button>
                                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                                        <div className="space-y-2">
                                            <h4 className="text-sm font-semibold text-slate-800">Dana Awal (satu kali)</h4>
                                            {currentInitialCosts.length === 0 ? (
                                                <p className="text-xs text-slate-500">Belum ada biaya dana awal.</p>
                                            ) : currentInitialCosts.map((cost) => (
                                                <div key={cost.id} className="flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 text-sm">
                                                    <div>
                                                        <p className="font-medium text-slate-800">{cost.name}</p>
                                                        <p className="text-xs text-slate-500">{formatCurrency(cost.amount)}</p>
                                                    </div>
                                                    <div className="flex gap-1">
                                                        <Button type="button" variant="ghost" size="sm" onClick={() => handleEditCost(cost.id)}>Edit</Button>
                                                        <Button type="button" variant="ghost" size="sm" onClick={() => void deleteAdditionalCost(cost.id)}>Hapus</Button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                        <div className="space-y-2">
                                            <h4 className="text-sm font-semibold text-slate-800">Biaya per Batch</h4>
                                            {currentBatchCosts.length === 0 ? (
                                                <p className="text-xs text-slate-500">Belum ada biaya per batch.</p>
                                            ) : currentBatchCosts.map((cost) => (
                                                <div key={cost.id} className="flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 text-sm">
                                                    <div>
                                                        <p className="font-medium text-slate-800">{cost.name}</p>
                                                        <p className="text-xs text-slate-500">{formatCurrency(cost.amount)}</p>
                                                    </div>
                                                    <div className="flex gap-1">
                                                        <Button type="button" variant="ghost" size="sm" onClick={() => handleEditCost(cost.id)}>Edit</Button>
                                                        <Button type="button" variant="ghost" size="sm" onClick={() => void deleteAdditionalCost(cost.id)}>Hapus</Button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </section>
                            </div>
                        )}

                        <div className="mt-5 grid grid-cols-2 gap-2 sm:flex sm:justify-end">
                            <Button variant="outline" className="w-full sm:w-auto" onClick={resetForm}>
                                Batal
                            </Button>
                            <Button className="w-full sm:w-auto" onClick={handleSubmit} disabled={isSaving}>
                                {editingId === null ? "Simpan Produk" : "Simpan Perubahan"}
                            </Button>
                        </div>
                    </section>
                )}

                {isLoading ? (
                    <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                        Memuat produk...
                    </div>
                ) : products.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
                        <Package className="mx-auto size-10 text-slate-300" />
                        <h2 className="mt-3 font-semibold text-slate-800">Belum ada produk</h2>
                        <p className="mt-1 text-sm text-slate-500">
                            Tambahkan produk pertama untuk mulai menghitung HPP.
                        </p>
                        <Button className="mt-5" onClick={handleOpenCreate}>
                            Tambah Produk
                        </Button>
                    </div>
                ) : (
                    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                        <div className="hidden grid-cols-[1fr_120px_140px_120px] gap-4 border-b border-slate-100 bg-slate-50 px-5 py-3 text-xs font-semibold uppercase text-slate-500 sm:grid">
                            <span>Nama Produk</span>
                            <span>Satuan</span>
                            <span>Jumlah Hasil</span>
                            <span className="text-right">Aksi</span>
                        </div>

                        <div className="divide-y divide-slate-100">
                            {products.map((product) => (
                                <article
                                    key={product.id}
                                    className="grid gap-3 px-5 py-4 sm:grid-cols-[1fr_120px_140px_120px] sm:items-center"
                                >
                                    <div>
                                        <p className="font-semibold text-slate-900">{product.name}</p>
                                        <p className="mt-1 text-xs text-slate-400 sm:hidden">
                                            {product.satuan} · {product.outputQuantity} hasil
                                        </p>
                                    </div>
                                    <span className="hidden text-sm text-slate-600 sm:block">
                                        {product.satuan}
                                    </span>
                                    <span className="hidden text-sm text-slate-600 sm:block">
                                        {product.outputQuantity}
                                    </span>
                                    <div className="flex justify-end gap-1">
                                        <button
                                            type="button"
                                            onClick={() => navigate(`/products/${product.id}`)}
                                            className="rounded-lg p-2 text-slate-500 transition hover:bg-blue-50 hover:text-blue-600"
                                            aria-label={`Lihat detail ${product.name}`}
                                        >
                                            <Eye className="size-4" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleEdit(product)}
                                            className="rounded-lg p-2 text-slate-500 transition hover:bg-blue-50 hover:text-blue-600"
                                            aria-label={`Edit ${product.name}`}
                                        >
                                            <Pencil className="size-4" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => void handleDelete(product)}
                                            className="rounded-lg p-2 text-slate-500 transition hover:bg-red-50 hover:text-red-600"
                                            aria-label={`Hapus ${product.name}`}
                                        >
                                            <Trash2 className="size-4" />
                                        </button>
                                    </div>
                                </article>
                            ))}
                        </div>
                    </section>
                )}
            </div>
        </div>
    );
}
