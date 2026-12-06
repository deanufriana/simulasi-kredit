import type { YearlyBreakdown } from "@/components/AmortizationChart";
import { percentToDecimal, yearToMonth } from "@/constant/formula";

export interface KprForm {
  per: string;
  pinjaman: {
    jumlah: number;
    periode: number;
  };
  bungaFix: {
    percentage: number;
    periode: number;
    total: number;
  };
  bungaFloating: {
    percentage: number;
    periode: number;
    total: number;
  };
}

export interface Scenario {
  id: string;
  name: string;
  form: KprForm;
  results: {
    installment: number;
    totalInterest: number;
    totalPayment: number;
  };
}

export interface AmortizationRow {
  atYear: number;
  atMonth: number;
  jumlahAngsuran: number;
  saldoPokok: number;
  angsuranPokok: number;
  angsuranBunga: number;
}

export interface AffordabilityInput {
  income: number;
  debts: number;
  dp: number;
  rate: number;
  tenor: number;
}

export interface AffordabilityResult {
  maxInstallment: number;
  maxLoan: number;
  maxPropertyPrice: number;
  dti: number;
}

export const DEFAULT_FORM: KprForm = {
  per: "year",
  pinjaman: {
    jumlah: 500000000,
    periode: 15,
  },
  bungaFix: {
    percentage: 5.5,
    periode: 3,
    total: 0,
  },
  bungaFloating: {
    percentage: 12,
    periode: 12,
    total: 0,
  },
};

export const RATE_PRESETS = [
  { label: "Promo 3.99% (3 Thn)", fixRate: 3.99, fixYears: 3, floatRate: 11.5 },
  { label: "Umum 5.5% (3 Thn)", fixRate: 5.5, fixYears: 3, floatRate: 12 },
  { label: "Konservatif 6.5% (5 Thn)", fixRate: 6.5, fixYears: 5, floatRate: 12.5 },
];

export const TENOR_PRESETS_YEARS = [10, 15, 20, 25];

export function parsePositiveNumber(val: string | null, fallback: number): number {
  if (!val) return fallback;
  const parsed = parseFloat(val);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

export function normalizeToYears(raw: KprForm): KprForm {
  if (raw.per !== "month") return raw;
  const tenorYears = Math.max(1, Math.round(raw.pinjaman.periode / 12));
  const fixYears = Math.min(tenorYears, Math.round(raw.bungaFix.periode / 12));
  return {
    ...raw,
    per: "year",
    pinjaman: { ...raw.pinjaman, periode: tenorYears },
    bungaFix: { ...raw.bungaFix, periode: fixYears },
    bungaFloating: { ...raw.bungaFloating, periode: Math.max(0, tenorYears - fixYears) },
  };
}

export function parseFormFromSearchParams(searchParams: URLSearchParams): KprForm | null {
  const hasQuery =
    searchParams.has("jumlah") ||
    searchParams.has("tenor") ||
    searchParams.has("fixRate") ||
    searchParams.has("fixTenor") ||
    searchParams.has("floatRate");

  if (!hasQuery) return null;

  const isMonth = searchParams.get("per") === "month";
  const jumlah = parsePositiveNumber(searchParams.get("jumlah"), DEFAULT_FORM.pinjaman.jumlah);
  const rawTenor = parsePositiveNumber(
    searchParams.get("tenor"),
    isMonth ? 180 : DEFAULT_FORM.pinjaman.periode,
  );
  const tenorYears = Math.max(1, isMonth ? Math.round(rawTenor / 12) : rawTenor);
  const fixRate = parsePositiveNumber(
    searchParams.get("fixRate"),
    DEFAULT_FORM.bungaFix.percentage,
  );
  const rawFixTenor = parsePositiveNumber(
    searchParams.get("fixTenor"),
    isMonth ? Math.min(36, rawTenor) : Math.min(3, tenorYears),
  );
  const fixYears = Math.min(tenorYears, isMonth ? Math.round(rawFixTenor / 12) : rawFixTenor);
  const floatRate = parsePositiveNumber(
    searchParams.get("floatRate"),
    DEFAULT_FORM.bungaFloating.percentage,
  );

  return {
    per: "year",
    pinjaman: { jumlah, periode: tenorYears },
    bungaFix: { percentage: fixRate, periode: fixYears, total: 0 },
    bungaFloating: {
      percentage: floatRate,
      periode: Math.max(0, tenorYears - fixYears),
      total: 0,
    },
  };
}

/**
 * Computes the monthly amortization schedule across fixed and floating rate phases.
 */
export function calculateAmortization(form: KprForm): AmortizationRow[] {
  const { pinjaman, bungaFix, bungaFloating, per } = form;
  let saldoPokok = Math.max(0, pinjaman.jumlah);
  // Initialize to full principal so a 0-year fixed period starts floating on the full loan.
  let saldoPokokSetelahBungaFix = saldoPokok;

  const periodePinjamanMonth = Math.max(0, Math.round(yearToMonth({ ...pinjaman, per })));
  const periodeBungaFixMonth = Math.min(
    periodePinjamanMonth,
    Math.max(0, Math.round(yearToMonth({ ...bungaFix, per }))),
  );
  const periodeBungaFloatMonth = Math.max(0, periodePinjamanMonth - periodeBungaFixMonth);

  return Array.from({ length: periodePinjamanMonth }).map((_, index) => {
    const atMonth = index + 1;
    const isFixPeriod = atMonth <= periodeBungaFixMonth;

    const currentPercent = isFixPeriod
      ? percentToDecimal(bungaFix.percentage)
      : percentToDecimal(bungaFloating.percentage);

    const remainingPeriode = isFixPeriod ? periodePinjamanMonth : periodeBungaFloatMonth;
    const currentBaseLoan = isFixPeriod ? pinjaman.jumlah : saldoPokokSetelahBungaFix;

    const iPerMonth = currentPercent / 12;
    const n = Math.max(1, remainingPeriode);

    const jumlahAngsuran =
      iPerMonth > 0
        ? (currentBaseLoan * iPerMonth) / (1 - Math.pow(1 + iPerMonth, -n))
        : currentBaseLoan / n;

    const angsuranBunga = (saldoPokok * currentPercent) / 12;
    const angsuranPokok = jumlahAngsuran - angsuranBunga;

    saldoPokok = Math.max(0, saldoPokok - angsuranPokok);

    if (atMonth === periodeBungaFixMonth) {
      saldoPokokSetelahBungaFix = saldoPokok;
    }

    return {
      atYear: Math.ceil(atMonth / 12),
      atMonth,
      jumlahAngsuran,
      saldoPokok,
      angsuranPokok,
      angsuranBunga,
    };
  });
}

export function calculateYearlyBreakdown(
  rows: AmortizationRow[],
  fixMonthsCount: number,
): YearlyBreakdown[] {
  const map = new Map<number, YearlyBreakdown>();
  rows.forEach((row) => {
    const existing = map.get(row.atYear);
    const isRowFix = row.atMonth <= fixMonthsCount;
    if (!existing) {
      map.set(row.atYear, {
        year: row.atYear,
        totalAngsuran: row.jumlahAngsuran,
        totalPokok: row.angsuranPokok,
        totalBunga: row.angsuranBunga,
        endingSaldo: row.saldoPokok,
        phase: isRowFix ? "fixed" : "floating",
      });
    } else {
      existing.totalAngsuran += row.jumlahAngsuran;
      existing.totalPokok += row.angsuranPokok;
      existing.totalBunga += row.angsuranBunga;
      existing.endingSaldo = row.saldoPokok;
      if (
        (existing.phase === "fixed" && !isRowFix) ||
        (existing.phase === "floating" && isRowFix)
      ) {
        existing.phase = "mixed";
      }
    }
  });
  return Array.from(map.values());
}

/**
 * Estimates maximum affordable loan and property price using the 30% gross-income DTI rule.
 */
export function calculateAffordability(input: AffordabilityInput): AffordabilityResult {
  const income = Math.max(0, input.income);
  const debts = Math.max(0, input.debts);
  const dp = Math.max(0, input.dp);
  const rate = Math.max(0, input.rate);
  const tenor = Math.max(0, input.tenor);

  const maxInstallmentBase = income * 0.3;
  const maxInstallment = Math.max(0, maxInstallmentBase - debts);

  const i = rate / 100 / 12;
  const n = tenor * 12;

  let maxLoan = 0;
  if (n > 0) {
    maxLoan = i > 0 ? maxInstallment / (i / (1 - Math.pow(1 + i, -n))) : maxInstallment * n;
  }

  const maxPropertyPrice = maxLoan + dp;
  const dti = income > 0 ? ((maxInstallment + debts) / income) * 100 : 0;

  return {
    maxInstallment,
    maxLoan,
    maxPropertyPrice,
    dti,
  };
}
