import { useRef, useState } from "react";
import { useNavigate } from "react-router";
import { ArrowLeft, Download, HardDriveUpload, Upload } from "lucide-react";
import { dataService } from "@/services/data.service";
import { useProductStore } from "@/stores/product.store";
import { useCostingStore } from "@/stores/costing.store";
import { Button } from "@/components/ui/button";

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

export default function Backup() {
    const navigate = useNavigate();
    const fetchProducts = useProductStore((state) => state.fetchProducts);
    const fetchAll = useCostingStore((state) => state.fetchAll);
    const restoreInputRef = useRef<HTMLInputElement>(null);
    const [isRestoring, setIsRestoring] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const handleBackup = async () => {
        setError("");
        setMessage("");
        try {
            const json = await dataService.exportData();
            downloadFile(
                new Blob([json], { type: "application/json" }),
                `cost-wise-backup-${new Date().toISOString().slice(0, 10)}.json`,
            );
            setMessage("Backup JSON berhasil dibuat.");
        } catch {
            setError("Gagal membuat backup JSON.");
        }
    };

    const handleRestore = async (file: File) => {
        setError("");
        setMessage("");
        const confirmed = window.confirm(
            "Restore akan mengganti seluruh data produk, bahan, resep, dan biaya tambahan saat ini. Lanjutkan?",
        );
        if (!confirmed) return;

        setIsRestoring(true);
        try {
            await dataService.importData(await file.text());
            await Promise.all([fetchProducts(), fetchAll()]);
            setMessage("Backup JSON berhasil dipulihkan.");
        } catch (restoreError) {
            setError(
                restoreError instanceof Error
                    ? restoreError.message
                    : "Gagal melakukan restore JSON.",
            );
        } finally {
            setIsRestoring(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 px-4 py-6 sm:px-8 sm:py-10">
            <div className="mx-auto max-w-3xl">
                <button
                    type="button"
                    onClick={() => navigate("/dashboard")}
                    className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-slate-900"
                >
                    <ArrowLeft className="size-4" />
                    Kembali ke Dashboard
                </button>

                <header className="mb-8">
                    <h1 className="text-3xl font-bold text-slate-900">Backup & Restore</h1>
                    <p className="mt-2 text-sm text-slate-500">
                        Simpan seluruh data ke JSON atau pulihkan dari backup sebelumnya.
                    </p>
                </header>

                {message && (
                    <p className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                        {message}
                    </p>
                )}
                {error && (
                    <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                        {error}
                    </p>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                    <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
                        <div className="mb-4 flex size-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                            <Download className="size-5" />
                        </div>
                        <h2 className="text-lg font-semibold text-slate-900">Backup JSON</h2>
                        <p className="mt-2 text-sm leading-relaxed text-slate-500">
                            Unduh seluruh produk, bahan baku, resep, dan biaya tambahan dalam satu file JSON.
                        </p>
                        <Button className="mt-5 w-full" onClick={() => void handleBackup()}>
                            Buat Backup
                        </Button>
                    </section>

                    <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
                        <div className="mb-4 flex size-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                            <HardDriveUpload className="size-5" />
                        </div>
                        <h2 className="text-lg font-semibold text-slate-900">Restore JSON</h2>
                        <p className="mt-2 text-sm leading-relaxed text-slate-500">
                            Pulihkan data dari file backup JSON. Data saat ini akan diganti.
                        </p>
                        <Button
                            variant="outline"
                            className="mt-5 w-full"
                            onClick={() => restoreInputRef.current?.click()}
                            disabled={isRestoring}
                        >
                            <Upload className="size-4" />
                            Pilih File JSON
                        </Button>
                        <input
                            ref={restoreInputRef}
                            type="file"
                            accept="application/json,.json"
                            className="hidden"
                            onChange={(event) => {
                                const file = event.target.files?.[0];
                                if (file) void handleRestore(file);
                                event.target.value = "";
                            }}
                        />
                    </section>
                </div>
            </div>
        </div>
    );
}
