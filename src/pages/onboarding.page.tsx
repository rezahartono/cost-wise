import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import {
    Check,
    CheckIcon,
    CirclePile,
    Goal,
    HandCoins,
    LoaderCircleIcon,
    ReceiptText,
    ScanBarcode,
} from "lucide-react";
import HeroBg from "../assets/hero.jpg";
import { useOnboardingStore } from "@/stores/onboarding.store";
import { useProductStore } from "@/stores/product.store";
import { useCostingStore } from "@/stores/costing.store";
import {
    Stepper,
    StepperContent,
    StepperIndicator,
    StepperItem,
    StepperNav,
    StepperPanel,
    StepperSeparator,
    StepperTitle,
    StepperTrigger,
} from "@/components/reui/stepper";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { AdditionalCostCategory } from "@/models/costing.model";
import {
    calculateProductEconomics,
    calculateHpp,
    DEFAULT_MARKUP_PERCENT,
} from "@/lib/costing";

const inputClass =
    "w-full rounded-lg border border-slate-200 bg-white/90 px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20";

const formatCurrency = (value: number) =>
    new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0,
    }).format(value);

export default function Onboarding() {
    const navigate = useNavigate();
    const {
        steps,
        currentStep,
        productId,
        nextStep,
        prevStep,
        goToStep,
        setProductId,
    } = useOnboardingStore();
    const addProduct = useProductStore((state) => state.addProduct);
    const updateProduct = useProductStore((state) => state.updateProduct);
    const products = useProductStore((state) => state.products);
    const fetchProducts = useProductStore((state) => state.fetchProducts);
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

    const [productDraft, setProductDraft] = useState({
        name: "",
        satuan: "pcs",
        outputQuantity: "1",
        marketPrice: "",
        initialCapital: "",
        dailySalesEstimate: "",
    });
    const [materialDraft, setMaterialDraft] = useState({
        name: "",
        unit: "gram",
        pricePerUnit: "",
    });
    const [editingMaterialId, setEditingMaterialId] = useState<number | null>(null);
    const [selectedMaterialId, setSelectedMaterialId] = useState<number | null>(null);
    const [recipeQuantity, setRecipeQuantity] = useState("1");
    const [additionalCostDraft, setAdditionalCostDraft] = useState<{
        name: string;
        amount: string;
        category: AdditionalCostCategory;
    }>({ name: "", amount: "", category: "perBatch" });
    const [editingCostId, setEditingCostId] = useState<number | null>(null);
    const [error, setError] = useState("");
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        void fetchProducts();
        void fetchAll();
    }, [fetchAll, fetchProducts]);

    useEffect(() => {
        if (!selectedMaterialId && materials.length > 0) {
            setSelectedMaterialId(materials[0].id);
        }
    }, [materials, selectedMaterialId]);

    useEffect(() => {
        if (productId === null) return;
        const product = products.find((item) => item.id === productId);
        if (product) {
            setProductDraft({
                name: product.name,
                satuan: product.satuan,
                outputQuantity: String(product.outputQuantity),
                marketPrice: String(product.marketPrice ?? ""),
                initialCapital: String(product.initialCapital ?? ""),
                dailySalesEstimate: String(product.dailySalesEstimate ?? ""),
            });
        }
    }, [productId, products]);

    const currentProduct = products.find((product) => product.id === productId);
    const currentRecipes = recipes.filter((recipe) => recipe.productId === productId);
    const currentCosts = additionalCosts.filter((cost) => cost.productId === productId);
    const currentInitialCosts = currentCosts.filter((cost) => cost.category === "initial");
    const currentBatchCosts = currentCosts.filter((cost) => cost.category !== "initial");
    const materialCost = useMemo(
        () =>
            currentRecipes.reduce((total, recipe) => {
                const material = materials.find((item) => item.id === recipe.materialId);
                return total + (material?.pricePerUnit ?? 0) * recipe.quantity;
            }, 0),
        [currentRecipes, materials],
    );
    const additionalCost = currentBatchCosts.reduce((total, cost) => total + cost.amount, 0);
    const initialAdditionalCost = currentInitialCosts.reduce(
        (total, cost) => total + cost.amount,
        0,
    );
    const hpp = calculateHpp(
        materialCost + additionalCost,
        currentProduct?.dailySalesEstimate ?? 0,
    );
    const economics = calculateProductEconomics({
        hpp: hpp ?? 0,
        outputQuantity: currentProduct?.outputQuantity ?? 0,
        markupPercent: DEFAULT_MARKUP_PERCENT,
        marketPrice: currentProduct?.marketPrice,
        initialCapital: currentProduct?.initialCapital,
        dailySalesEstimate: currentProduct?.dailySalesEstimate,
    });
    const isLast = currentStep === steps.length;
    const hasValidSalesEstimate = Number(productDraft.dailySalesEstimate) > 0;
    const canProceed =
        currentStep === 1
            ? hasValidSalesEstimate &&
                (productId !== null ||
                    (productDraft.name.trim().length > 0 &&
                        Number(productDraft.outputQuantity) > 0))
            : currentStep === 2
                ? materials.length > 0
                : currentStep === 3
                    ? currentRecipes.length > 0
                    : true;

    const handleValueChange = (step: number) => {
        if (step <= currentStep) {
            goToStep(step);
        }
    };

    const handleNext = async () => {
        if (!canProceed) return;
        setError("");

        if (currentStep === 1) {
            if (
                !productDraft.name.trim() ||
                Number(productDraft.outputQuantity) <= 0 ||
                Number(productDraft.dailySalesEstimate) <= 0
            ) {
                setError("Nama produk, jumlah hasil, dan estimasi jual harian (> 0) wajib diisi.");
                return;
            }
            setIsSaving(true);
            const data = {
                name: productDraft.name.trim(),
                satuan: productDraft.satuan.trim() || "pcs",
                outputQuantity: Number(productDraft.outputQuantity),
                marketPrice: Number(productDraft.marketPrice) || 0,
                initialCapital: Number(productDraft.initialCapital) || 0,
                dailySalesEstimate: Number(productDraft.dailySalesEstimate) || 0,
            };
            if (productId === null) {
                const id = Date.now();
                await addProduct({ id, ...data });
                setProductId(id);
            } else {
                await updateProduct(productId, data);
            }
            setIsSaving(false);
            nextStep();
            return;
        }

        if (currentStep === 2) {
            if (materials.length === 0) {
                setError("Tambahkan minimal satu bahan baku.");
                return;
            }
            nextStep();
            return;
        }

        if (currentStep === 3) {
            if (currentRecipes.length === 0) {
                setError("Tambahkan minimal satu bahan ke resep.");
                return;
            }
            nextStep();
            return;
        }

        if (currentStep === 4) {
            nextStep();
            return;
        }

        navigate("/dashboard");
    };

    const handleAddMaterial = async () => {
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
        if (productId === null || selectedMaterialId === null || Number(recipeQuantity) <= 0) {
            setError("Pilih bahan dan masukkan jumlah yang digunakan.");
            return;
        }
        setIsSaving(true);
        await addRecipe({
            id: Date.now(),
            productId,
            materialId: selectedMaterialId,
            quantity: Number(recipeQuantity),
        });
        setRecipeQuantity("1");
        setIsSaving(false);
    };

    const handleAddAdditionalCost = async () => {
        setError("");
        if (productId === null || !additionalCostDraft.name.trim() || Number(additionalCostDraft.amount) <= 0) {
            setError("Nama biaya dan jumlah wajib diisi.");
            return;
        }
        setIsSaving(true);
        const data = {
            name: additionalCostDraft.name.trim(),
            amount: Number(additionalCostDraft.amount),
            category: additionalCostDraft.category,
        };
        if (editingCostId === null) {
            await addAdditionalCost({ id: Date.now(), productId, ...data });
        } else {
            await updateAdditionalCost(editingCostId, data);
        }
        setAdditionalCostDraft({ name: "", amount: "", category: "perBatch" });
        setEditingCostId(null);
        setIsSaving(false);
    };

    const handleEditAdditionalCost = (id: number) => {
        const cost = additionalCosts.find((item) => item.id === id);
        if (!cost) return;
        setEditingCostId(id);
        setAdditionalCostDraft({
            name: cost.name,
            amount: String(cost.amount),
            category: cost.category ?? "perBatch",
        });
    };

    const stepIcon = (id: string) => {
        const iconClass = "size-5 shrink-0";
        if (id === "add_product") return <ScanBarcode className={iconClass} />;
        if (id === "add_materials") return <CirclePile className={`${iconClass} scale-150`} />;
        if (id === "add_recipes") return <ReceiptText className={`${iconClass} scale-110`} />;
        if (id === "add_additional_costs") return <HandCoins className={`${iconClass} scale-110`} />;
        return <Goal className={`${iconClass} scale-110`} />;
    };

    return (
        <div className="relative flex h-dvh w-full items-center justify-center overflow-hidden px-3 py-2 sm:px-4 sm:py-4">
            <div className="absolute inset-0 z-0">
                <img src={HeroBg} alt="UMKM Background" className="h-full w-full scale-110 object-cover blur-sm" />
                <div className="absolute inset-0 bg-linear-to-b from-slate-50/90 via-white/80 to-blue-50/90 backdrop-blur-sm" />
            </div>

            <div className="relative z-10 h-[calc(100dvh-16px)] w-full max-w-4xl overflow-hidden rounded-2xl border border-white/70 bg-white/75 p-3 shadow-xl shadow-slate-900/10 backdrop-blur-md sm:h-[calc(100dvh-32px)] sm:p-6">
                <Stepper
                    value={currentStep}
                    onValueChange={handleValueChange}
                    indicators={{
                        completed: <CheckIcon className="size-3.5" />,
                        loading: <LoaderCircleIcon className="size-3.5 animate-spin" />,
                    }}
                    className="flex h-full w-full flex-col"
                >
                    <StepperNav className="grid w-full grid-cols-5 gap-1 sm:gap-2">
                        {steps.map((step, index) => {
                            const stepNum = index + 1;
                            return (
                                <StepperItem key={step.id} step={stepNum} className="relative min-w-0">
                                    <StepperTrigger className="w-full flex-col items-center gap-2" asChild>
                                        <StepperIndicator className="size-10 shrink-0 -translate-x-1 border-2 data-[state=completed]:bg-emerald-500 data-[state=completed]:text-white data-[state=inactive]:border-slate-200 data-[state=inactive]:bg-white data-[state=inactive]:text-slate-400">
                                            {currentStep > stepNum ? <Check className="size-5 shrink-0" /> : stepIcon(step.id)}
                                        </StepperIndicator>
                                        <StepperTitle className="min-h-10 w-full break-words text-center text-[9px] leading-tight text-slate-600 sm:min-h-8 sm:text-xs">
                                            {step.title}
                                        </StepperTitle>
                                    </StepperTrigger>
                                    {index < steps.length - 1 && (
                                        <StepperSeparator className="absolute left-1/2 right-[calc(-50%+1rem)] top-4 h-px bg-slate-200 group-data-[state=completed]/step:bg-emerald-400" />
                                    )}
                                </StepperItem>
                            );
                        })}
                    </StepperNav>

                    <StepperPanel className="min-h-0 flex-1 overflow-hidden">
                        <StepperContent value={1} className="h-full overflow-hidden py-2 sm:py-4">
                            <div className="mx-auto max-w-md space-y-4">
                                <div className="text-center">
                                    <Badge>Langkah 1 dari 5</Badge>
                                    <h2 className="mt-3 text-xl font-bold text-slate-800">Buat Produk</h2>
                                    <p className="mt-1 text-sm text-slate-500">Jumlah hasil adalah jumlah unit dari satu batch produksi.</p>
                                </div>
                                <label className="block text-sm font-medium text-slate-700">Nama Produk<input className={inputClass} value={productDraft.name} onChange={(event) => setProductDraft({ ...productDraft, name: event.target.value })} placeholder="Contoh: Kue Brownies" /></label>
                                <div className="grid grid-cols-2 gap-3">
                                    <label className="block text-sm font-medium text-slate-700">Satuan<input className={inputClass} value={productDraft.satuan} onChange={(event) => setProductDraft({ ...productDraft, satuan: event.target.value })} /></label>
                                    <label className="block text-sm font-medium text-slate-700">Jumlah Hasil / Batch<input type="number" min="1" className={inputClass} value={productDraft.outputQuantity} onChange={(event) => setProductDraft({ ...productDraft, outputQuantity: event.target.value })} /></label>
                                </div>
                                <label className="block text-sm font-medium text-slate-700">Harga Pasaran per {productDraft.satuan}<input type="number" min="0" className={inputClass} value={productDraft.marketPrice} onChange={(event) => setProductDraft({ ...productDraft, marketPrice: event.target.value })} placeholder="Opsional" /></label>
                                <section className="space-y-3 rounded-lg border border-amber-200 bg-amber-50/60 p-3">
                                    <div>
                                        <h3 className="text-sm font-semibold text-slate-800">Data Awal & Dana</h3>
                                        <p className="text-xs text-slate-500">Data ini terpisah dan tidak ditambahkan ke biaya produksi per batch atau HPP.</p>
                                    </div>
                                        <div className="grid gap-3 sm:grid-cols-2">
                                            <label className="block text-sm font-medium text-slate-700">Dana / Modal Awal<input type="number" min="0" className={inputClass} value={productDraft.initialCapital} onChange={(event) => setProductDraft({ ...productDraft, initialCapital: event.target.value })} placeholder="Opsional" /></label>
                                            <label className="block text-sm font-medium text-slate-700">Estimasi Jual / Hari (wajib, &gt; 0)<input type="number" min="0.01" step="any" required className={inputClass} value={productDraft.dailySalesEstimate} onChange={(event) => setProductDraft({ ...productDraft, dailySalesEstimate: event.target.value })} placeholder="Contoh: 10" /></label>
                                    </div>
                                </section>
                                    <p className="text-xs text-slate-500">HPP = (bahan baku + biaya tambahan per batch) ÷ estimasi jual harian. Rekomendasi harga = HPP + {DEFAULT_MARKUP_PERCENT}% HPP. Harga pasar hanya pembanding.</p>
                            </div>
                        </StepperContent>

                        <StepperContent value={2} className="h-full overflow-hidden py-2 sm:py-4">
                            <div className="mx-auto max-w-lg space-y-4">
                                <div className="text-center"><Badge>Langkah 2 dari 5</Badge><h2 className="mt-3 text-xl font-bold text-slate-800">Tambah Bahan Baku</h2></div>
                                <div className="grid gap-3 sm:grid-cols-3">
                                    <input className={inputClass} value={materialDraft.name} onChange={(event) => setMaterialDraft({ ...materialDraft, name: event.target.value })} placeholder="Nama bahan" />
                                    <input className={inputClass} value={materialDraft.unit} onChange={(event) => setMaterialDraft({ ...materialDraft, unit: event.target.value })} placeholder="Satuan" />
                                    <input type="number" min="0" className={inputClass} value={materialDraft.pricePerUnit} onChange={(event) => setMaterialDraft({ ...materialDraft, pricePerUnit: event.target.value })} placeholder="Harga beli per satuan" />
                                </div>
                                <p className="text-xs text-slate-500">Satuan harga beli harus sama dengan satuan pemakaian di resep, misalnya harga per gram dan resep dalam gram.</p>
                                <Button type="button" variant="outline" onClick={handleAddMaterial} disabled={isSaving}>{editingMaterialId === null ? "Tambah Bahan" : "Simpan Bahan"}</Button>
                                <div className="space-y-2">{materials.map((material) => <div key={material.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm"><div><span>{material.name}</span><p className="text-slate-500">{formatCurrency(material.pricePerUnit)} / {material.unit}</p></div><Button type="button" variant="ghost" size="sm" onClick={() => handleEditMaterial(material.id)}>Edit</Button></div>)}</div>
                            </div>
                        </StepperContent>

                        <StepperContent value={3} className="h-full overflow-hidden py-2 sm:py-4">
                            <div className="mx-auto max-w-lg space-y-4">
                                <div className="text-center"><Badge>Langkah 3 dari 5</Badge><h2 className="mt-3 text-xl font-bold text-slate-800">Buat Resep per Batch</h2><p className="mt-1 text-sm text-slate-500">Masukkan jumlah bahan untuk menghasilkan satu batch.</p></div>
                                <div className="grid gap-3 sm:grid-cols-2">
                                    <select className={inputClass} value={selectedMaterialId ?? ""} onChange={(event) => setSelectedMaterialId(Number(event.target.value))}>{materials.map((material) => <option key={material.id} value={material.id}>{material.name} ({material.unit})</option>)}</select>
                                    <input type="number" min="0" className={inputClass} value={recipeQuantity} onChange={(event) => setRecipeQuantity(event.target.value)} placeholder="Jumlah digunakan" />
                                </div>
                                <Button type="button" variant="outline" onClick={handleAddRecipe} disabled={isSaving}>Tambah ke Resep</Button>
                                <div className="space-y-2">{currentRecipes.map((recipe) => { const material = materials.find((item) => item.id === recipe.materialId); return <div key={recipe.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm"><div><span>{material?.name}</span><p className="text-slate-500">{recipe.quantity} {material?.unit}</p></div><Button type="button" variant="ghost" size="sm" onClick={() => void deleteRecipe(recipe.id)}>Hapus</Button></div>; })}</div>
                            </div>
                        </StepperContent>

                        <StepperContent value={4} className="h-full overflow-hidden py-2 sm:py-4">
                            <div className="mx-auto max-w-lg space-y-4">
                                <div className="text-center"><Badge>Langkah 4 dari 5</Badge><h2 className="mt-3 text-xl font-bold text-slate-800">Biaya Tambahan</h2><p className="mt-1 text-sm text-slate-500">Pisahkan biaya satu kali dari biaya yang berulang di setiap batch.</p></div>
                                <div className="grid gap-3 sm:grid-cols-3">
                                    <select className={inputClass} value={additionalCostDraft.category} onChange={(event) => setAdditionalCostDraft({ ...additionalCostDraft, category: event.target.value === "initial" ? "initial" : "perBatch" })}>
                                        <option value="initial">Dana Awal (satu kali)</option>
                                        <option value="perBatch">Biaya per Batch</option>
                                    </select>
                                    <input className={inputClass} value={additionalCostDraft.name} onChange={(event) => setAdditionalCostDraft({ ...additionalCostDraft, name: event.target.value })} placeholder="Nama biaya" />
                                    <input type="number" min="0" className={inputClass} value={additionalCostDraft.amount} onChange={(event) => setAdditionalCostDraft({ ...additionalCostDraft, amount: event.target.value })} placeholder={additionalCostDraft.category === "initial" ? "Jumlah biaya satu kali" : "Total biaya per batch"} />
                                </div>
                                <Button type="button" variant="outline" onClick={handleAddAdditionalCost} disabled={isSaving}>{editingCostId === null ? "Tambah Biaya" : "Simpan Biaya"}</Button>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div className="space-y-2">
                                        <h3 className="text-sm font-semibold text-slate-800">Dana Awal (satu kali)</h3>
                                        {currentInitialCosts.length === 0 ? <p className="text-xs text-slate-500">Belum ada biaya dana awal.</p> : currentInitialCosts.map((cost) => <div key={cost.id} className="flex items-center justify-between rounded-lg bg-amber-50 px-3 py-2 text-sm"><div><span>{cost.name}</span><p className="text-slate-500">{formatCurrency(cost.amount)}</p></div><div className="flex gap-1"><Button type="button" variant="ghost" size="sm" onClick={() => handleEditAdditionalCost(cost.id)}>Edit</Button><Button type="button" variant="ghost" size="sm" onClick={() => void deleteAdditionalCost(cost.id)}>Hapus</Button></div></div>)}
                                    </div>
                                    <div className="space-y-2">
                                        <h3 className="text-sm font-semibold text-slate-800">Biaya per Batch</h3>
                                        {currentBatchCosts.length === 0 ? <p className="text-xs text-slate-500">Belum ada biaya per batch.</p> : currentBatchCosts.map((cost) => <div key={cost.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm"><div><span>{cost.name}</span><p className="text-slate-500">{formatCurrency(cost.amount)}</p></div><div className="flex gap-1"><Button type="button" variant="ghost" size="sm" onClick={() => handleEditAdditionalCost(cost.id)}>Edit</Button><Button type="button" variant="ghost" size="sm" onClick={() => void deleteAdditionalCost(cost.id)}>Hapus</Button></div></div>)}
                                    </div>
                                </div>
                            </div>
                        </StepperContent>

                        <StepperContent value={5} className="h-full overflow-hidden py-2 sm:py-4">
                            <div className="mx-auto max-w-md space-y-4 text-center">
                                <Badge>Langkah 5 dari 5</Badge>
                                <h2 className="text-xl font-bold text-slate-800">Siap Menggunakan Cost Wise</h2>
                                <div className="rounded-xl border border-slate-200 bg-white/80 p-4 text-left">
                                    <p className="font-semibold text-slate-800">{currentProduct?.name}</p>
                                    <p className="text-sm text-slate-500">{currentRecipes.length} bahan · {currentBatchCosts.length} biaya per batch · {currentInitialCosts.length} biaya dana awal</p>
                                    <div className="mt-3 grid gap-2 border-t border-slate-100 pt-3 sm:grid-cols-2">
                                        <div><span className="text-sm text-slate-500">HPP per {currentProduct?.satuan}</span><p className="text-xl font-bold text-blue-600">{hpp === null ? "Belum tersedia" : formatCurrency(hpp)}</p></div>
                                        {hpp !== null && <div><span className="text-sm text-slate-500">Harga jual rekomendasi / batch</span><p className="text-xl font-bold text-emerald-600">{formatCurrency(economics.recommendedPricePerBatch)}</p><p className="text-xs text-slate-500">{formatCurrency(economics.recommendedPrice)} per {currentProduct?.satuan}</p></div>}
                                        <div><span className="text-sm text-slate-500">Harga pasaran</span><p className="text-lg font-semibold text-slate-800">{formatCurrency(currentProduct?.marketPrice ?? 0)}</p></div>
                                        {hpp !== null && <div><span className="text-sm text-slate-500">{economics.profitPerUnit < 0 ? "Estimasi rugi" : "Estimasi laba"} per {currentProduct?.satuan}</span><p className={`text-lg font-semibold ${economics.profitPerUnit < 0 ? "text-red-700" : "text-slate-800"}`}>{formatCurrency(economics.profitPerUnit)}</p></div>}
                                        {hpp !== null && <div><span className="text-sm text-slate-500">{economics.profitPerBatch < 0 ? "Estimasi rugi" : "Estimasi laba"} / batch</span><p className={`text-lg font-semibold ${economics.profitPerBatch < 0 ? "text-red-700" : "text-slate-800"}`}>{formatCurrency(economics.profitPerBatch)}</p></div>}
                                        {hpp !== null && <div><span className="text-sm text-slate-500">Tambahan dari HPP</span><p className="text-lg font-semibold text-slate-800">{economics.recommendedMarkupPercent.toFixed(0)}%</p></div>}
                                        {hpp !== null && (currentProduct?.marketPrice ?? 0) > 0 && <div><span className="text-sm text-slate-500">Margin jika dijual di harga pasar</span><p className={`text-lg font-semibold ${(economics.marketMarginPercent ?? 0) < 0 ? "text-red-700" : "text-slate-800"}`}>{economics.marketMarginPercent?.toFixed(1) ?? "0.0"}%</p></div>}
                                        <div><span className="text-sm text-slate-500">Dana / Modal Awal</span><p className="text-lg font-semibold text-slate-800">{formatCurrency(currentProduct?.initialCapital ?? 0)}</p></div>
                                        <div><span className="text-sm text-slate-500">Biaya Dana Awal</span><p className="text-lg font-semibold text-slate-800">{formatCurrency(initialAdditionalCost)}</p></div>
                                        <div><span className="text-sm text-slate-500">Modal Awal untuk Balik Modal</span><p className="text-lg font-semibold text-slate-800">{formatCurrency(currentProduct?.initialCapital ?? 0)}</p></div>
                                        <div><span className="text-sm text-slate-500">Total Biaya / Batch</span><p className="text-lg font-semibold text-slate-800">{formatCurrency(materialCost + additionalCost)}</p></div>
                                    </div>
                                    <div className="mt-3 rounded-lg bg-blue-50 p-3">
                                        <p className="text-sm font-semibold text-blue-800">
                                            {economics.breakEvenDays !== null
                                                ? `Estimasi modal balik pada hari ke-${economics.breakEvenDays}.`
                                                : economics.breakEvenStatus === "no-investment"
                                                  ? "Tidak ada dana awal yang perlu dikembalikan."
                                                  : economics.breakEvenStatus === "missing-sales"
                                                    ? "Isi estimasi penjualan harian untuk menghitung modal balik."
                                                    : "Laba harian belum positif, jadi modal belum dapat diproyeksikan kembali."}
                                        </p>
                                        <p className="mt-1 text-xs text-blue-700">Biaya Dana Awal adalah rincian dari Modal Awal dan tidak dihitung dua kali.</p>
                                        {hpp === null ? (
                                            <p className="mt-1 text-xs text-amber-800">Estimasi jual harian harus lebih dari 0 untuk menghitung HPP dan proyeksi laba.</p>
                                        ) : (
                                            <>
                                                <p className={`mt-1 text-xs ${economics.profitPerDay < 0 ? "text-red-700" : "text-blue-700"}`}>Estimasi {economics.estimatedSalesPerDay} {currentProduct?.satuan} terjual / hari · omzet {formatCurrency(economics.revenuePerDay)} · biaya produksi {formatCurrency(economics.productionCostPerDay)} · laba operasional {formatCurrency(economics.profitPerDay)} / hari.</p>
                                                <p className="mt-1 text-xs text-blue-700">Proyeksi laba: {formatCurrency(economics.profitPerWeek)} / minggu · {formatCurrency(economics.profitPerMonth)} / bulan.</p>
                                                <p className={`mt-1 text-xs ${economics.profitAfterInitialCapitalDay < 0 ? "text-red-700" : "text-blue-700"}`}>Laba/rugi setelah modal awal (dikurangkan sekali): {formatCurrency(economics.profitAfterInitialCapitalDay)} hari pertama · {formatCurrency(economics.profitAfterInitialCapitalWeek)} minggu pertama · {formatCurrency(economics.profitAfterInitialCapitalMonth)} bulan pertama.</p>
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </StepperContent>
                    </StepperPanel>

                    {error && <p className="text-center text-sm text-red-600">{error}</p>}
                    <div className="flex items-center justify-between gap-2.5">
                        <Button variant="outline" onClick={prevStep} disabled={currentStep === 1}>Kembali</Button>
                        <Button onClick={handleNext} disabled={isSaving || !canProceed}>{isLast ? "Selesai" : "Lanjut"}</Button>
                    </div>
                </Stepper>
            </div>
        </div>
    );
}