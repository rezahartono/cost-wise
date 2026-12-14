import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import {
    ArrowLeft,
    Eye,
    Package,
    Pencil,
    Plus,
    Trash2,
    X,
} from "lucide-react";
import { useProductStore } from "@/stores/product.store";
import type { Product } from "@/models/product.model";
import { Button } from "@/components/ui/button";

const inputClass =
    "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20";

export default function Products() {
    const navigate = useNavigate();
    const products = useProductStore((state) => state.products);
    const isLoading = useProductStore((state) => state.isLoading);
    const fetchProducts = useProductStore((state) => state.fetchProducts);
    const addProduct = useProductStore((state) => state.addProduct);
    const updateProduct = useProductStore((state) => state.updateProduct);
    const deleteProduct = useProductStore((state) => state.deleteProduct);

    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [draft, setDraft] = useState({
        name: "",
        satuan: "pcs",
        outputQuantity: "1",
    });
    const [error, setError] = useState("");
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        void fetchProducts();
    }, [fetchProducts]);

    const resetForm = () => {
        setDraft({ name: "", satuan: "pcs", outputQuantity: "1" });
        setEditingId(null);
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
        });
        setError("");
        setIsFormOpen(true);
    };

    const handleSubmit = async () => {
        setError("");
        if (!draft.name.trim() || Number(draft.outputQuantity) <= 0) {
            setError("Nama produk dan jumlah hasil wajib diisi.");
            return;
        }

        setIsSaving(true);
        const data = {
            name: draft.name.trim(),
            satuan: draft.satuan.trim() || "pcs",
            outputQuantity: Number(draft.outputQuantity),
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
                    <Button className="w-full sm:w-auto" onClick={handleOpenCreate}>
                        <Plus className="size-4" />
                        Tambah Produk
                    </Button>
                </header>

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

                        <div className="grid gap-4 sm:grid-cols-3">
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
                                Jumlah Hasil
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
                        </div>

                        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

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
