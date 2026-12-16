export const DEFAULT_MARKUP_PERCENT = 25;

export function calculateHpp(
    totalBatchCost: number,
    estimatedSalesQuantity: number,
): number | null {
    if (
        !Number.isFinite(totalBatchCost) ||
        !Number.isFinite(estimatedSalesQuantity) ||
        estimatedSalesQuantity <= 0
    ) {
        return null;
    }

    return totalBatchCost / estimatedSalesQuantity;
}

interface ProductEconomicsInput {
    hpp: number;
    outputQuantity: number;
    markupPercent: number;
    marketPrice?: number;
    initialCapital?: number;
    dailySalesEstimate?: number;
}

export interface AnnualProfitProjectionPoint {
    label: string;
    tooltipLabel: string;
    periodNumber: number;
    startDate: string;
    date: string;
    netProfitAfterCapital: number;
    roiPercent: number | null;
}

export type ProfitProjectionInterval = "daily" | "weekly" | "monthly";

export function calculateAnnualProfitProjection(
    profitPerDay: number,
    initialCapital: number,
    startDateValue: string,
    interval: ProfitProjectionInterval,
) {
    const safeCapital = Math.max(0, initialCapital);
    const [year, month, day] = startDateValue.split("-").map(Number);
    const startDate = new Date(year, month - 1, day);
    if (
        !Number.isFinite(startDate.getTime()) ||
        startDate.getFullYear() !== year ||
        startDate.getMonth() !== month - 1 ||
        startDate.getDate() !== day
    ) {
        return { points: [], peakPoint: null };
    }

    const endMonth = startDate.getMonth() + 12;
    const endDate = new Date(startDate.getFullYear(), endMonth, 1);
    const lastDayOfEndMonth = new Date(
        endDate.getFullYear(),
        endDate.getMonth() + 1,
        0,
    ).getDate();
    endDate.setDate(Math.min(startDate.getDate(), lastDayOfEndMonth));
    const daysBetween = (first: Date, second: Date) =>
        (Date.UTC(
            second.getFullYear(),
            second.getMonth(),
            second.getDate(),
        ) -
            Date.UTC(first.getFullYear(), first.getMonth(), first.getDate())) /
        86_400_000;
    const horizonDays = daysBetween(startDate, endDate);
    const addDays = (date: Date, days: number) =>
        new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
    const formatDateKey = (date: Date) =>
        `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    const periods: Array<{
        startDate: Date;
        endDate: Date;
        periodNumber: number;
        elapsedDays: number;
    }> = [];
    if (interval === "daily") {
        for (let dayNumber = 1; dayNumber <= horizonDays; dayNumber += 1) {
            const date = addDays(startDate, dayNumber - 1);
            periods.push({
                startDate: date,
                endDate: date,
                periodNumber: dayNumber,
                elapsedDays: dayNumber,
            });
        }
    } else if (interval === "weekly") {
        for (
            let elapsedBefore = 0, weekNumber = 1;
            elapsedBefore < horizonDays;
            weekNumber += 1
        ) {
            const elapsedDays = Math.min(elapsedBefore + 7, horizonDays);
            periods.push({
                startDate: addDays(startDate, elapsedBefore),
                endDate: addDays(startDate, elapsedDays - 1),
                periodNumber: weekNumber,
                elapsedDays,
            });
            elapsedBefore = elapsedDays;
        }
    } else {
        let periodStart = startDate;
        for (let monthNumber = 1; monthNumber <= 12; monthNumber += 1) {
            const targetMonth = startDate.getMonth() + monthNumber;
            const nextBoundary = new Date(
                startDate.getFullYear(),
                targetMonth,
                1,
            );
            const lastDayOfMonth = new Date(
                nextBoundary.getFullYear(),
                nextBoundary.getMonth() + 1,
                0,
            ).getDate();
            nextBoundary.setDate(Math.min(startDate.getDate(), lastDayOfMonth));
            const elapsedDays = daysBetween(startDate, nextBoundary);
            periods.push({
                startDate: periodStart,
                endDate: addDays(nextBoundary, -1),
                periodNumber: monthNumber,
                elapsedDays,
            });
            periodStart = nextBoundary;
        }
    }

    const shortDateFormatter = new Intl.DateTimeFormat("id-ID", {
        day: "numeric",
        month: "short",
    });
    const fullDateFormatter = new Intl.DateTimeFormat("id-ID", {
        dateStyle: "medium",
    });
    const intervalLabels: Record<ProfitProjectionInterval, string> = {
        daily: "Hari",
        weekly: "Minggu",
        monthly: "Bulan",
    };
    const points = periods.map(
        ({
            startDate: periodStart,
            endDate: periodEnd,
            periodNumber,
            elapsedDays,
        }) => {
            const netProfitAfterCapital =
                profitPerDay * elapsedDays - safeCapital;
            return {
                label:
                    interval === "daily"
                        ? shortDateFormatter.format(periodEnd)
                        : interval === "weekly"
                          ? `Mg ${periodNumber}`
                          : `Bln ${periodNumber}`,
                tooltipLabel: `${intervalLabels[interval]} ke-${periodNumber} · ${fullDateFormatter.format(periodStart)}–${fullDateFormatter.format(periodEnd)}`,
                periodNumber,
                startDate: formatDateKey(periodStart),
                date: formatDateKey(periodEnd),
                netProfitAfterCapital,
                roiPercent:
                    safeCapital > 0
                        ? (netProfitAfterCapital / safeCapital) * 100
                        : null,
            };
        },
    );
    const peakPoint =
        safeCapital > 0 && points.length > 0
            ? points.reduce((peak, point) =>
                  point.roiPercent !== null &&
                  (peak.roiPercent === null ||
                      point.roiPercent > peak.roiPercent)
                      ? point
                      : peak,
              )
            : null;

    return { points, peakPoint };
}

export function calculateProductEconomics({
    hpp,
    outputQuantity,
    markupPercent,
    marketPrice,
    initialCapital = 0,
    dailySalesEstimate = 0,
}: ProductEconomicsInput) {
    const safeMarkup = Math.max(0, Math.min(markupPercent, 90));
    const recommendedPrice = hpp * (1 + safeMarkup / 100);
    const hasMarketPrice =
        typeof marketPrice === "number" &&
        Number.isFinite(marketPrice) &&
        marketPrice > 0;
    const profitPerUnit = recommendedPrice - hpp;
    const safeOutputQuantity = Math.max(0, outputQuantity);
    const recommendedPricePerBatch = recommendedPrice * safeOutputQuantity;
    const profitPerBatch = profitPerUnit * safeOutputQuantity;
    const recommendedMarginPercent =
        recommendedPrice > 0 ? (profitPerUnit / recommendedPrice) * 100 : 0;
    const recommendedMarkupPercent = safeMarkup;
    const marketProfitPerUnit = hasMarketPrice ? marketPrice - hpp : null;
    const marketProfitPerBatch =
        marketProfitPerUnit === null
            ? null
            : marketProfitPerUnit * safeOutputQuantity;
    const marketMarginPercent =
        hasMarketPrice && marketPrice > 0 && marketProfitPerUnit !== null
            ? (marketProfitPerUnit / marketPrice) * 100
            : null;
    const estimatedSalesPerDay = Math.max(0, dailySalesEstimate);
    const revenuePerDay = recommendedPrice * estimatedSalesPerDay;
    const productionCostPerDay = hpp * estimatedSalesPerDay;
    const profitPerDay = revenuePerDay - productionCostPerDay;
    const profitPerWeek = profitPerDay * 7;
    const profitPerMonth = profitPerDay * 30;
    const safeCapital = Math.max(0, initialCapital);
    const breakEvenStatus =
        safeCapital <= 0
            ? "no-investment"
            : estimatedSalesPerDay <= 0
              ? "missing-sales"
              : profitPerDay <= 0
                ? "unprofitable"
                : "calculated";
    const breakEvenDays =
        breakEvenStatus === "calculated"
            ? Math.ceil(safeCapital / profitPerDay)
            : null;

    return {
        recommendedPrice,
        marketProfitPerUnit,
        marketProfitPerBatch,
        profitPerUnit,
        recommendedMarginPercent,
        recommendedMarkupPercent,
        marketMarginPercent,
        estimatedSalesPerDay,
        revenuePerDay,
        productionCostPerDay,
        profitPerDay,
        profitPerWeek,
        profitPerMonth,
        profitAfterInitialCapitalDay: profitPerDay - safeCapital,
        profitAfterInitialCapitalWeek: profitPerWeek - safeCapital,
        profitAfterInitialCapitalMonth: profitPerMonth - safeCapital,
        breakEvenDays,
        breakEvenStatus,
        recommendedPricePerBatch,
        profitPerBatch,
    };
}
