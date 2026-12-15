interface ProductEconomicsInput {
    hpp: number;
    marginPercent: number;
    initialCapital?: number;
    dailySalesEstimate?: number;
}

export function calculateProductEconomics({
    hpp,
    marginPercent,
    initialCapital = 0,
    dailySalesEstimate = 0,
}: ProductEconomicsInput) {
    const safeMargin = Math.max(0, Math.min(marginPercent, 90));
    const recommendedPrice =
        safeMargin < 100 ? hpp / (1 - safeMargin / 100) : 0;
    const profitPerUnit = Math.max(0, recommendedPrice - hpp);
    const profitPerDay = profitPerUnit * Math.max(0, dailySalesEstimate);
    const profitPerWeek = profitPerDay * 7;
    const profitPerMonth = profitPerDay * 30;
    const safeCapital = Math.max(0, initialCapital);
    const breakEvenDays =
        safeCapital > 0 && profitPerDay > 0
            ? Math.ceil(safeCapital / profitPerDay)
            : null;

    return {
        recommendedPrice,
        profitPerUnit,
        profitPerDay,
        profitPerWeek,
        profitPerMonth,
        breakEvenDays,
        profitAfterCapitalDay: profitPerDay - safeCapital,
        profitAfterCapitalWeek: profitPerWeek - safeCapital,
        profitAfterCapitalMonth: profitPerMonth - safeCapital,
    };
}
