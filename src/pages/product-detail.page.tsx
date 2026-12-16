import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router";
import {
    CartesianGrid,
    Line,
    LineChart,
    ReferenceLine,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";
import {
    ArrowLeft,
    Calculator,
    CalendarDays,
    CircleDollarSign,
    Package,
    ReceiptText,
    TrendingUp,
} from "lucide-react";
import { useProductStore } from "@/stores/product.store";
import { useCostingStore } from "@/stores/costing.store";
import { Button } from "@/components/ui/button";
import {
    calculateAnnualProfitProjection,
    calculateProductEconomics,
    calculateHpp,
    DEFAULT_MARKUP_PERCENT,
    type ProfitProjectionInterval,
} from "@/lib/costing";

const formatCurrency = (value: number) =>
    new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0,
    }).format(value);

const formatCompactCurrency = (value: number) =>
    new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        notation: "compact",
        maximumFractionDigits: 1,
    }).format(value);

const toDateKey = (date: Date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

export default function ProductDetail() {
    const navigate = useNavigate();
    const { id } = useParams();
    const productId = Number(id);
    const [projectionStartDate, setProjectionStartDate] = useState(() => {
        const today = new Date();
        return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    });
    const [calendarMonth, setCalendarMonth] = useState(() => {
        const today = new Date();
        return new Date(today.getFullYear(), today.getMonth(), 1);
    });
    const [projectionInterval, setProjectionInterval] =
        useState<ProfitProjectionInterval>("monthly");
    const products = useProductStore((state) => state.products);
    const fetchProducts = useProductStore((state) => state.fetchProducts);
    const {
        materials,
        recipes,
        additionalCosts,
        fetchAll,
    } = useCostingStore();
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
    const productInitialCosts = useMemo(
        () => productCosts.filter((cost) => cost.category === "initial"),
        [productCosts],
    );
    const productBatchCosts = useMemo(
        () => productCosts.filter((cost) => cost.category !== "initial"),
        [productCosts],
    );

    const materialCost = productRecipes.reduce((total, recipe) => {
        const material = materials.find((item) => item.id === recipe.materialId);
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
    const totalInitialInvestment = product?.initialCapital ?? 0;
    const totalCost = materialCost + additionalCost;
    const hpp = calculateHpp(totalCost, product?.dailySalesEstimate ?? 0);
    const economics = calculateProductEconomics({
        hpp: hpp ?? 0,
        outputQuantity: product?.outputQuantity ?? 0,
        markupPercent: DEFAULT_MARKUP_PERCENT,
        marketPrice: product?.marketPrice,
        initialCapital: totalInitialInvestment,
        dailySalesEstimate: product?.dailySalesEstimate,
    });
    const annualProjection =
        hpp === null || !projectionStartDate
            ? null
            : calculateAnnualProfitProjection(
                economics.profitPerDay,
                totalInitialInvestment,
                projectionStartDate,
                projectionInterval,
            );
    const projectionIntervalLabel = {
        daily: "Hari",
        weekly: "Minggu",
        monthly: "Bulan",
    }[projectionInterval];
    const projectionStart = projectionStartDate
        ? new Date(`${projectionStartDate}T00:00:00`)
        : null;
    const firstProjectionMonth = projectionStart
        ? new Date(
            projectionStart.getFullYear(),
            projectionStart.getMonth(),
            1,
        )
        : null;
    const lastProjectionDate =
        annualProjection?.points[annualProjection.points.length - 1]?.date;
    const lastProjectionMonth = lastProjectionDate
        ? new Date(`${lastProjectionDate}T00:00:00`)
        : null;
    lastProjectionMonth?.setDate(1);
    const calendarMonthIndex =
        calendarMonth.getFullYear() * 12 + calendarMonth.getMonth();
    const canShowPreviousMonth =
        firstProjectionMonth !== null &&
        calendarMonthIndex >
        firstProjectionMonth.getFullYear() * 12 +
        firstProjectionMonth.getMonth();
    const canShowNextMonth =
        lastProjectionMonth !== null &&
        calendarMonthIndex <
        lastProjectionMonth.getFullYear() * 12 +
        lastProjectionMonth.getMonth();
    const calendarMonthStart = new Date(
        calendarMonth.getFullYear(),
        calendarMonth.getMonth(),
        1,
    );
    const calendarLeadingDays = (calendarMonthStart.getDay() + 6) % 7;
    const daysInCalendarMonth = new Date(
        calendarMonth.getFullYear(),
        calendarMonth.getMonth() + 1,
        0,
    ).getDate();
    const calendarCells: Array<number | null> = Array.from(
        { length: calendarLeadingDays + daysInCalendarMonth },
        (_, index) =>
            index < calendarLeadingDays ? null : index - calendarLeadingDays + 1,
    );
    while (calendarCells.length % 7 !== 0) calendarCells.push(null);
    const calendarMonthLabel = new Intl.DateTimeFormat("id-ID", {
        month: "long",
        year: "numeric",
    }).format(calendarMonth);
    const hasMarketPrice = (product?.marketPrice ?? 0) > 0;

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
                            <p className="mt-1 text-2xl font-bold text-blue-700">{hpp === null ? "Belum tersedia" : formatCurrency(hpp)}</p>
                        </div>
                    </div>
                </header>

                <section className="mb-6 grid gap-4 sm:grid-cols-3">
                    <div className="rounded-xl border border-slate-200 bg-white p-5">
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-slate-500">Biaya Bahan / Batch</span>
                            <ReceiptText className="size-5 text-amber-500" />
                        </div>
                        <p className="mt-3 text-xl font-bold text-slate-900">{formatCurrency(materialCost)}</p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-5">
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-slate-500">Biaya Tambahan / Batch</span>
                            <CircleDollarSign className="size-5 text-emerald-500" />
                        </div>
                        <p className="mt-3 text-xl font-bold text-slate-900">{formatCurrency(additionalCost)}</p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-5">
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-slate-500">Total Biaya / Batch</span>
                            <Calculator className="size-5 text-blue-500" />
                        </div>
                        <p className="mt-3 text-xl font-bold text-slate-900">{formatCurrency(totalCost)}</p>
                    </div>
                </section>

                <section className="mb-6 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
                    <div>
                        <div>
                            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-600">
                                <TrendingUp className="size-4" />
                                Rekomendasi Harga Jual
                            </div>
                            <p className="mt-1 text-sm text-slate-500">
                                HPP = (bahan baku + biaya tambahan per batch) ÷ estimasi penjualan harian. Harga rekomendasi = HPP + {DEFAULT_MARKUP_PERCENT}% HPP. {hasMarketPrice
                                    ? "Harga pasar hanya menjadi pembanding."
                                    : ""}
                            </p>
                        </div>
                    </div>

                    {hpp === null ? (
                        <p className="mt-4 rounded-lg bg-amber-50 p-4 text-sm text-amber-800">
                            Isi estimasi penjualan harian lebih dari 0 untuk menghitung HPP dan rekomendasi harga.
                        </p>
                    ) : (
                        <>
                            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                                <div className="rounded-lg bg-slate-50 p-4">
                                    <span className="text-xs text-slate-500">HPP per {product.satuan}</span>
                                    <p className="mt-1 text-lg font-bold text-slate-900">{formatCurrency(hpp)}</p>
                                </div>
                                <div className="rounded-lg bg-emerald-50 p-4">
                                    <span className="text-xs text-emerald-600">Harga Jual Rekomendasi / Batch</span>
                                    <p className="mt-1 text-lg font-bold text-emerald-700">{formatCurrency(economics.recommendedPricePerBatch)}</p>
                                    <p className="text-xs text-slate-500">{formatCurrency(economics.recommendedPrice)} per {product.satuan}</p>
                                </div>
                                {hasMarketPrice && (
                                    <div className="rounded-lg bg-slate-50 p-4">
                                        <span className="text-xs text-slate-600">Margin jika dijual di Harga Pasar</span>
                                        <p className={`mt-1 text-lg font-bold ${(economics.marketMarginPercent ?? 0) < 0 ? "text-red-700" : "text-slate-800"}`}>
                                            {economics.marketMarginPercent?.toFixed(1) ?? "0.0"}%
                                        </p>
                                        <p className="text-xs text-slate-500">
                                            Laba/rugi pasar: {formatCurrency(economics.marketProfitPerBatch ?? 0)} / batch
                                        </p>
                                    </div>
                                )}
                                <div className="rounded-lg bg-blue-50 p-4">
                                    <span className="text-xs text-blue-600">{economics.profitPerBatch < 0 ? "Estimasi Rugi" : "Estimasi Laba"} / Batch</span>
                                    <p className={`mt-1 text-lg font-bold ${economics.profitPerBatch < 0 ? "text-red-700" : "text-blue-700"}`}>{formatCurrency(economics.profitPerBatch)}</p>
                                    <p className="text-xs text-slate-500">{formatCurrency(economics.profitPerUnit)} per {product.satuan}</p>
                                </div>
                                <div className="rounded-lg bg-amber-50 p-4">
                                    <span className="text-xs text-amber-600">Tambahan dari HPP</span>
                                    <p className="mt-1 text-lg font-bold text-amber-700">{economics.recommendedMarkupPercent.toFixed(0)}%</p>
                                </div>
                            </div>
                            <p className="mt-3 text-xs text-slate-500">
                                Harga rekomendasi per batch dihitung dari harga rekomendasi per unit × jumlah hasil batch.
                            </p>
                        </>
                    )}
                </section>

                <section className="mb-6 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
                    <h2 className="text-lg font-semibold text-slate-900">Dana Awal & Proyeksi Laba</h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Dana awal sudah termasuk biaya satu kali dan dipakai untuk estimasi balik modal. Biaya dana awal hanya rincian, tidak ditambahkan lagi dan tidak masuk HPP. Proyeksi laba berdasarkan perkiraan penjualan {product.dailySalesEstimate ?? 0} {product.satuan} per hari.
                    </p>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                        <div className="rounded-lg bg-slate-50 p-4">
                            <span className="text-xs text-slate-500">Dana / Modal Awal</span>
                            <p className="mt-1 text-lg font-bold text-slate-900">{formatCurrency(product.initialCapital ?? 0)}</p>
                        </div>
                        <div className="rounded-lg bg-amber-50 p-4">
                            <span className="text-xs text-amber-700">Biaya Dana Awal</span>
                            <p className="mt-1 text-lg font-bold text-amber-700">{formatCurrency(initialAdditionalCost)}</p>
                        </div>
                        <div className="rounded-lg bg-amber-50 p-4">
                            <span className="text-xs text-amber-700">Modal Awal untuk Balik Modal</span>
                            <p className="mt-1 text-lg font-bold text-amber-700">{formatCurrency(totalInitialInvestment)}</p>
                        </div>
                        <div className="rounded-lg bg-blue-50 p-4">
                            <span className="text-xs text-blue-600">Estimasi Modal Balik</span>
                            <p className="mt-1 text-lg font-bold text-blue-700">
                                {economics.breakEvenDays !== null
                                    ? `Hari ke-${economics.breakEvenDays}`
                                    : economics.breakEvenStatus === "no-investment"
                                        ? "Tidak ada dana awal"
                                        : economics.breakEvenStatus === "missing-sales"
                                            ? "Isi estimasi penjualan"
                                            : "Laba belum positif"}
                            </p>
                        </div>
                        <div className="rounded-lg bg-slate-50 p-4">
                            <span className="text-xs text-slate-500">Penjualan Estimasi / Hari</span>
                            <p className="mt-1 text-lg font-bold text-slate-900">{economics.estimatedSalesPerDay} {product.satuan}</p>
                        </div>
                        {hpp === null ? (
                            <div className="rounded-lg bg-amber-50 p-4 text-sm text-amber-800 sm:col-span-2 lg:col-span-5">
                                Isi estimasi penjualan harian lebih dari 0 untuk menghitung omzet, biaya produksi, laba, dan modal balik.
                            </div>
                        ) : (
                            <>
                                <div className="rounded-lg bg-slate-50 p-4">
                                    <span className="text-xs text-slate-500">Omzet Estimasi / Hari</span>
                                    <p className="mt-1 text-lg font-bold text-slate-900">{formatCurrency(economics.revenuePerDay)}</p>
                                </div>
                                <div className="rounded-lg bg-slate-50 p-4">
                                    <span className="text-xs text-slate-500">Biaya Produksi Estimasi / Hari</span>
                                    <p className="mt-1 text-lg font-bold text-slate-900">{formatCurrency(economics.productionCostPerDay)}</p>
                                </div>
                                <div className="rounded-lg bg-emerald-50 p-4">
                                    <span className="text-xs text-emerald-600">Proyeksi Laba / Hari</span>
                                    <p className={`mt-1 text-lg font-bold ${economics.profitPerDay < 0 ? "text-red-700" : "text-emerald-700"}`}>{formatCurrency(economics.profitPerDay)}</p>
                                </div>
                                <div className="rounded-lg bg-emerald-50 p-4">
                                    <span className="text-xs text-emerald-600">Proyeksi Laba / Minggu</span>
                                    <p className={`mt-1 text-lg font-bold ${economics.profitPerWeek < 0 ? "text-red-700" : "text-emerald-700"}`}>{formatCurrency(economics.profitPerWeek)}</p>
                                </div>
                                <div className="rounded-lg bg-emerald-50 p-4 sm:col-span-2 lg:col-span-1">
                                    <span className="text-xs text-emerald-600">Proyeksi Laba / Bulan</span>
                                    <p className={`mt-1 text-lg font-bold ${economics.profitPerMonth < 0 ? "text-red-700" : "text-emerald-700"}`}>{formatCurrency(economics.profitPerMonth)}</p>
                                </div>
                            </>
                        )}
                    </div>
                    {hpp !== null && <div className="mt-4 border-t border-slate-100 pt-4">
                        <h3 className="text-sm font-semibold text-slate-800">Proyeksi Laba/Rugi setelah Modal Awal</h3>
                        <p className="mt-1 text-xs text-slate-500">Modal awal dikurangkan satu kali dari laba kumulatif setiap periode, bukan sebagai biaya batch.</p>
                        <div className="mt-3 grid gap-3 sm:grid-cols-3">
                            <div className="rounded-lg bg-slate-50 p-4">
                                <span className="text-xs text-slate-500">Hari Pertama</span>
                                <p className={`mt-1 text-lg font-bold ${economics.profitAfterInitialCapitalDay < 0 ? "text-red-700" : "text-emerald-700"}`}>{formatCurrency(economics.profitAfterInitialCapitalDay)}</p>
                            </div>
                            <div className="rounded-lg bg-slate-50 p-4">
                                <span className="text-xs text-slate-500">Minggu Pertama</span>
                                <p className={`mt-1 text-lg font-bold ${economics.profitAfterInitialCapitalWeek < 0 ? "text-red-700" : "text-emerald-700"}`}>{formatCurrency(economics.profitAfterInitialCapitalWeek)}</p>
                            </div>
                            <div className="rounded-lg bg-slate-50 p-4">
                                <span className="text-xs text-slate-500">Bulan Pertama</span>
                                <p className={`mt-1 text-lg font-bold ${economics.profitAfterInitialCapitalMonth < 0 ? "text-red-700" : "text-emerald-700"}`}>{formatCurrency(economics.profitAfterInitialCapitalMonth)}</p>
                            </div>
                        </div>
                    </div>}
                    {hpp !== null && (
                        <div className="mt-6 border-t border-slate-100 pt-5">
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                <div>
                                    <h2 className="text-lg font-semibold text-slate-900">Proyeksi Laba/Rugi 1 Tahun</h2>
                                    <p className="mt-1 text-sm text-slate-500">
                                        Pilih tanggal mulai dan interval untuk melihat perkembangan proyeksi modal awal dikurangkan satu kali.
                                    </p>
                                </div>
                            </div>
                            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                                <label className="block text-sm font-medium text-slate-700">
                                    Tanggal mulai
                                    <input
                                        type="date"
                                        value={projectionStartDate}
                                        onChange={(event) => {
                                            const value = event.target.value;
                                            setProjectionStartDate(value);
                                            if (value) {
                                                const [year, month] = value
                                                    .split("-")
                                                    .map(Number);
                                                setCalendarMonth(
                                                    new Date(year, month - 1, 1),
                                                );
                                            }
                                        }}
                                        className="mt-1 block rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                                    />
                                </label>
                                <div
                                    className="flex flex-wrap gap-2"
                                    role="group"
                                    aria-label="Interval proyeksi"
                                >
                                    {(
                                        [
                                            ["daily", "Per hari"],
                                            ["weekly", "Per minggu"],
                                            ["monthly", "Per bulan"],
                                        ] as const
                                    ).map(([interval, label]) => (
                                        <button
                                            key={interval}
                                            type="button"
                                            aria-pressed={projectionInterval === interval}
                                            onClick={() =>
                                                setProjectionInterval(interval)
                                            }
                                            className={`rounded-lg px-3 py-2 text-sm font-medium ${projectionInterval === interval
                                                ? "bg-blue-600 text-white"
                                                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                                                }`}
                                        >
                                            {label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            {annualProjection && (
                                <div className="mt-5">
                                    <div className="flex items-center justify-between gap-3">
                                        <button
                                            type="button"
                                            aria-label="Bulan sebelumnya"
                                            disabled={!canShowPreviousMonth}
                                            onClick={() =>
                                                setCalendarMonth(
                                                    new Date(
                                                        calendarMonth.getFullYear(),
                                                        calendarMonth.getMonth() - 1,
                                                        1,
                                                    ),
                                                )
                                            }
                                            className="rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
                                        >
                                            Sebelumnya
                                        </button>
                                        <h3 className="font-semibold capitalize text-slate-900">
                                            <CalendarDays className="mr-2 inline size-4" />
                                            {calendarMonthLabel}
                                        </h3>
                                        <button
                                            type="button"
                                            aria-label="Bulan berikutnya"
                                            disabled={!canShowNextMonth}
                                            onClick={() =>
                                                setCalendarMonth(
                                                    new Date(
                                                        calendarMonth.getFullYear(),
                                                        calendarMonth.getMonth() + 1,
                                                        1,
                                                    ),
                                                )
                                            }
                                            className="rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
                                        >
                                            Berikutnya
                                        </button>
                                    </div>
                                    <div className="mt-3 grid grid-cols-7 gap-px overflow-hidden rounded-lg border border-slate-200 bg-slate-200">
                                        {["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map(
                                            (weekday) => (
                                                <div
                                                    key={weekday}
                                                    className="bg-slate-50 py-2 text-center text-xs font-semibold text-slate-600"
                                                >
                                                    {weekday}
                                                </div>
                                            ),
                                        )}
                                        {calendarCells.map((day, index) => {
                                            if (day === null) {
                                                return (
                                                    <div
                                                        key={`empty-${index}`}
                                                        className="min-h-20 bg-white sm:min-h-24"
                                                    />
                                                );
                                            }
                                            const date = new Date(
                                                calendarMonth.getFullYear(),
                                                calendarMonth.getMonth(),
                                                day,
                                            );
                                            const dateKey = toDateKey(date);
                                            const event = annualProjection.points.find(
                                                (point) =>
                                                    point.startDate <= dateKey &&
                                                    point.date >= dateKey,
                                            );
                                            const showEventLabel =
                                                event !== undefined &&
                                                (event.startDate === dateKey ||
                                                    (day === 1 &&
                                                        event.startDate < dateKey));
                                            const eventTone =
                                                event === undefined
                                                    ? "bg-white"
                                                    : event.netProfitAfterCapital < 0
                                                        ? "bg-red-50"
                                                        : event.periodNumber % 2 === 0
                                                            ? "bg-emerald-100"
                                                            : "bg-emerald-50";
                                            return (
                                                <div
                                                    key={dateKey}
                                                    className={`min-h-20 p-1 sm:min-h-24 sm:p-2 ${eventTone}`}
                                                    title={
                                                        event
                                                            ? `${event.tooltipLabel}: ${formatCurrency(event.netProfitAfterCapital)}`
                                                            : undefined
                                                    }
                                                >
                                                    <span className="text-xs font-medium text-slate-700">
                                                        {day}
                                                    </span>
                                                    {event && showEventLabel ? (
                                                        <div className="mt-1 rounded px-1 py-1 text-[10px] leading-tight text-slate-800 sm:text-xs">
                                                            <p className="truncate font-semibold">
                                                                {formatCompactCurrency(event.netProfitAfterCapital)}
                                                            </p>
                                                            {event.roiPercent !== null && (
                                                                <p className="truncate">
                                                                    ROI {event.roiPercent.toFixed(1)}%
                                                                </p>
                                                            )}
                                                        </div>
                                                    ) : event ? (
                                                        <div
                                                            className={`mt-2 h-2 rounded-full ${event.netProfitAfterCapital < 0
                                                                ? "bg-red-400"
                                                                : "bg-emerald-500"
                                                                }`}
                                                            aria-hidden="true"
                                                        />
                                                    ) : null}
                                                </div>
                                            );
                                        })}
                                    </div>
                                    <p className="mt-2 text-xs text-slate-500">
                                        Warna kalender membentang sepanjang rentang event; nilai laba/rugi kumulatif tampil di awal rentang.
                                    </p>
                                </div>
                            )}
                            {!projectionStartDate ? (
                                <p className="mt-4 rounded-lg bg-amber-50 p-4 text-sm text-amber-800">
                                    Pilih tanggal mulai untuk menampilkan proyeksi.
                                </p>
                            ) : annualProjection ? (
                                <>
                                    <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                        {annualProjection.peakPoint ? (
                                            <div className="rounded-lg bg-emerald-50 px-4 py-3 sm:text-right">
                                                <span className="text-xs text-emerald-700">ROI tertinggi</span>
                                                <p className="text-lg font-bold text-emerald-800">
                                                    {annualProjection.peakPoint.roiPercent?.toFixed(1)}%
                                                </p>
                                                <p className="text-xs text-emerald-700">
                                                    {projectionIntervalLabel} ke-{annualProjection.peakPoint.periodNumber}
                                                </p>
                                                <p className="text-xs text-emerald-700">
                                                    {formatCurrency(annualProjection.peakPoint.netProfitAfterCapital)} laba/rugi
                                                </p>
                                            </div>
                                        ) : (
                                            <p className="rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-600">
                                                ROI tidak tersedia karena modal awal belum diisi.
                                            </p>
                                        )}
                                    </div>
                                    <div className="mt-5 h-72 w-full">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <LineChart
                                                data={annualProjection.points}
                                                margin={{ top: 8, right: 12, left: 8, bottom: 4 }}
                                            >
                                                <CartesianGrid strokeDasharray="3 3" />
                                                <XAxis
                                                    dataKey="label"
                                                    interval="preserveStartEnd"
                                                    minTickGap={18}
                                                    tick={{ fontSize: 12 }}
                                                />
                                                <YAxis
                                                    tickFormatter={(value: number) =>
                                                        formatCompactCurrency(value)
                                                    }
                                                    tick={{ fontSize: 12 }}
                                                    width={84}
                                                />
                                                <Tooltip
                                                    formatter={(value) =>
                                                        formatCurrency(Number(value))
                                                    }
                                                    labelFormatter={(label, payload) =>
                                                        payload[0]?.payload?.tooltipLabel ??
                                                        String(label)
                                                    }
                                                />
                                                <ReferenceLine y={0} stroke="#64748b" />
                                                <Line
                                                    type="monotone"
                                                    dataKey="netProfitAfterCapital"
                                                    name="Laba/rugi kumulatif"
                                                    stroke="#059669"
                                                    strokeWidth={3}
                                                    dot={false}
                                                    activeDot={{ r: 5 }}
                                                />
                                            </LineChart>
                                        </ResponsiveContainer>
                                    </div>
                                </>
                            ) : (
                                <p className="mt-4 rounded-lg bg-amber-50 p-4 text-sm text-amber-800">
                                    Tanggal mulai tidak valid.
                                </p>
                            )}
                        </div>
                    )}
                </section>

                <div className="grid gap-6 lg:grid-cols-2">
                    <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
                        <h2 className="mb-4 text-lg font-semibold text-slate-900">Rincian Dana Awal (satu kali)</h2>
                        {productInitialCosts.length === 0 ? (
                            <p className="text-sm text-slate-500">Belum ada biaya dana awal.</p>
                        ) : (
                            <div className="space-y-3">
                                {productInitialCosts.map((cost) => (
                                    <div key={cost.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3">
                                        <span className="font-medium text-slate-800">{cost.name}</span>
                                        <span className="font-semibold text-slate-700">{formatCurrency(cost.amount)}</span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>

                    <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
                        <h2 className="mb-4 text-lg font-semibold text-slate-900">Resep Bahan per Batch</h2>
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
                        <h2 className="mb-4 text-lg font-semibold text-slate-900">Biaya Tambahan per Batch</h2>
                        {productBatchCosts.length === 0 ? (
                            <p className="text-sm text-slate-500">Belum ada biaya tambahan.</p>
                        ) : (
                            <div className="space-y-3">
                                {productBatchCosts.map((cost) => (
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
