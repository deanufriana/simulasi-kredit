import { percentToDecimal, yearToMonth } from "@/constant/formula";

export type InterestMethod = "annuity" | "flat" | "effective";
export type LoanType = "kpr" | "kendaraan" | "kta" | "kur";
export type TenorUnit = "year" | "month";

export interface KprForm {
  loanType: LoanType;
  method: InterestMethod;
  per: TenorUnit;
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

export interface YearlyBreakdown {
  year: number;
  totalAngsuran: number;
  totalPokok: number;
  totalBunga: number;
  endingSaldo: number;
  phase: "fixed" | "floating" | "mixed";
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

export interface LoanTypePreset {
  id: LoanType;
  label: string;
  assetLabel: string;
  showDpOption: boolean;
  maxLoan: number;
  loanStep: number;
  defaultForm: KprForm;
}

export const DEFAULT_FORM: KprForm = {
  loanType: "kpr",
  method: "annuity",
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

export const LOAN_TYPE_PRESETS: Record<LoanType, LoanTypePreset> = {
  kpr: {
    id: "kpr",
    label: "KPR",
    assetLabel: "Harga Properti",
    showDpOption: true,
    maxLoan: 5_000_000_000,
    loanStep: 25_000_000,
    defaultForm: DEFAULT_FORM,
  },
  kendaraan: {
    id: "kendaraan",
    label: "Mobil / Motor",
    assetLabel: "Harga Kendaraan",
    showDpOption: true,
    maxLoan: 1_500_000_000,
    loanStep: 10_000_000,
    defaultForm: {
      loanType: "kendaraan",
      method: "flat",
      per: "year",
      pinjaman: { jumlah: 200_000_000, periode: 5 },
      bungaFix: { percentage: 6, periode: 5, total: 0 },
      bungaFloating: { percentage: 6, periode: 0, total: 0 },
    },
  },
  kta: {
    id: "kta",
    label: "KTA / Multiguna",
    assetLabel: "Harga Barang",
    showDpOption: false,
    maxLoan: 500_000_000,
    loanStep: 5_000_000,
    defaultForm: {
      loanType: "kta",
      method: "flat",
      per: "month",
      pinjaman: { jumlah: 50_000_000, periode: 24 },
      bungaFix: { percentage: 10, periode: 24, total: 0 },
      bungaFloating: { percentage: 10, periode: 0, total: 0 },
    },
  },
  kur: {
    id: "kur",
    label: "KUR / Usaha",
    assetLabel: "Nilai Aset",
    showDpOption: false,
    maxLoan: 500_000_000,
    loanStep: 5_000_000,
    defaultForm: {
      loanType: "kur",
      method: "effective",
      per: "month",
      pinjaman: { jumlah: 100_000_000, periode: 36 },
      bungaFix: { percentage: 6, periode: 36, total: 0 },
      bungaFloating: { percentage: 6, periode: 0, total: 0 },
    },
  },
};

export const RATE_PRESETS = [
  { label: "Promo 3.99% (3 Thn)", fixRate: 3.99, fixYears: 3, floatRate: 11.5 },
  { label: "Umum 5.5% (3 Thn)", fixRate: 5.5, fixYears: 3, floatRate: 12 },
  { label: "Konservatif 6.5% (5 Thn)", fixRate: 6.5, fixYears: 5, floatRate: 12.5 },
];

export const TENOR_PRESETS_YEARS = [10, 15, 20, 25];
export const TENOR_PRESETS_MONTHS = [12, 24, 36, 48, 60];

export function parsePositiveNumber(val: string | null, fallback: number): number {
  if (!val) return fallback;
  const parsed = parseFloat(val);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

export function normalizeForm(raw: Partial<KprForm>): KprForm {
  const per: TenorUnit = raw.per === "month" ? "month" : "year";
  const loanType: LoanType =
    raw.loanType && raw.loanType in LOAN_TYPE_PRESETS ? raw.loanType : "kpr";
  const method: InterestMethod =
    raw.method === "flat" || raw.method === "effective" || raw.method === "annuity"
      ? raw.method
      : "annuity";

  const periode = Math.max(0, raw.pinjaman?.periode ?? DEFAULT_FORM.pinjaman.periode);
  const fixPeriode = Math.min(periode, Math.max(0, raw.bungaFix?.periode ?? 0));

  return {
    loanType,
    method,
    per,
    pinjaman: {
      jumlah: Math.max(0, raw.pinjaman?.jumlah ?? DEFAULT_FORM.pinjaman.jumlah),
      periode,
    },
    bungaFix: {
      percentage: Math.max(0, raw.bungaFix?.percentage ?? DEFAULT_FORM.bungaFix.percentage),
      periode: fixPeriode,
      total: 0,
    },
    bungaFloating: {
      percentage: Math.max(
        0,
        raw.bungaFloating?.percentage ?? DEFAULT_FORM.bungaFloating.percentage,
      ),
      periode: Math.max(0, periode - fixPeriode),
      total: 0,
    },
  };
}

export function normalizeToYears(raw: KprForm): KprForm {
  const base = normalizeForm(raw);
  if (base.per !== "month") return base;
  const tenorYears = Math.max(1, Math.round(base.pinjaman.periode / 12));
  const fixYears = Math.min(tenorYears, Math.round(base.bungaFix.periode / 12));
  return {
    ...base,
    per: "year",
    pinjaman: { ...base.pinjaman, periode: tenorYears },
    bungaFix: { ...base.bungaFix, periode: fixYears },
    bungaFloating: { ...base.bungaFloating, periode: Math.max(0, tenorYears - fixYears) },
  };
}

export function parseFormFromSearchParams(searchParams: URLSearchParams): KprForm | null {
  const hasQuery =
    searchParams.has("jumlah") ||
    searchParams.has("tenor") ||
    searchParams.has("fixRate") ||
    searchParams.has("fixTenor") ||
    searchParams.has("floatRate") ||
    searchParams.has("type") ||
    searchParams.has("method");

  if (!hasQuery) return null;

  const rawType = searchParams.get("type");
  const loanType: LoanType =
    rawType === "kpr" || rawType === "kendaraan" || rawType === "kta" || rawType === "kur"
      ? rawType
      : "kpr";

  const rawMethod = searchParams.get("method");
  const method: InterestMethod =
    rawMethod === "flat" || rawMethod === "effective" || rawMethod === "annuity"
      ? rawMethod
      : (LOAN_TYPE_PRESETS[loanType].defaultForm.method ?? "annuity");

  const perParam = searchParams.get("per");
  const per: TenorUnit =
    perParam === "month" || perParam === "year"
      ? perParam
      : LOAN_TYPE_PRESETS[loanType].defaultForm.per;
  const presetDefault = LOAN_TYPE_PRESETS[loanType].defaultForm;

  const jumlah = parsePositiveNumber(searchParams.get("jumlah"), presetDefault.pinjaman.jumlah);
  const tenor = Math.max(
    1,
    parsePositiveNumber(
      searchParams.get("tenor"),
      per === "month" && presetDefault.per === "year"
        ? presetDefault.pinjaman.periode * 12
        : presetDefault.pinjaman.periode,
    ),
  );
  const fixRate = parsePositiveNumber(
    searchParams.get("fixRate"),
    presetDefault.bungaFix.percentage,
  );
  const defaultFixTenor = method === "annuity" ? Math.min(per === "month" ? 36 : 3, tenor) : tenor;
  const fixTenor = Math.min(
    tenor,
    parsePositiveNumber(searchParams.get("fixTenor"), defaultFixTenor),
  );
  const floatRate = parsePositiveNumber(
    searchParams.get("floatRate"),
    presetDefault.bungaFloating.percentage,
  );

  return {
    loanType,
    method,
    per,
    pinjaman: { jumlah, periode: tenor },
    bungaFix: { percentage: fixRate, periode: fixTenor, total: 0 },
    bungaFloating: {
      percentage: floatRate,
      periode: Math.max(0, tenor - fixTenor),
      total: 0,
    },
  };
}

/**
 * Estimates the equivalent annual effective interest rate for a given flat rate and term.
 */
export function estimateEffectiveRateFromFlat(
  flatRatePercent: number,
  totalMonths: number,
): number {
  if (flatRatePercent <= 0 || totalMonths <= 1) return Math.max(0, flatRatePercent);
  const flatMonthly = 1 / totalMonths + flatRatePercent / 100 / 12;

  let low = 0;
  let high = 2; // 200% annual ceiling
  for (let iter = 0; iter < 40; iter++) {
    const mid = (low + high) / 2;
    const i = mid / 12;
    const annMonthly = i > 0 ? i / (1 - Math.pow(1 + i, -totalMonths)) : 1 / totalMonths;
    if (annMonthly < flatMonthly) {
      low = mid;
    } else {
      high = mid;
    }
  }
  return Math.round(((low + high) / 2) * 1000) / 10;
}

/**
 * Computes the monthly amortization schedule for annuity (fixed+floating), flat, or effective loans.
 */
export function calculateAmortization(form: KprForm): AmortizationRow[] {
  const { pinjaman, bungaFix, bungaFloating, per, method } = form;
  const principal = Math.max(0, pinjaman.jumlah);
  let saldoPokok = principal;

  const periodePinjamanMonth = Math.max(0, Math.round(yearToMonth({ ...pinjaman, per })));
  if (periodePinjamanMonth === 0) return [];

  if (method === "flat") {
    const rateDecimal = percentToDecimal(Math.max(0, bungaFix.percentage));
    const angsuranPokok = principal / periodePinjamanMonth;
    const angsuranBunga = (principal * rateDecimal) / 12;
    const jumlahAngsuran = angsuranPokok + angsuranBunga;

    return Array.from({ length: periodePinjamanMonth }).map((_, index) => {
      const atMonth = index + 1;
      saldoPokok = Math.max(0, saldoPokok - angsuranPokok);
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

  if (method === "effective") {
    const rateDecimal = percentToDecimal(Math.max(0, bungaFix.percentage));
    const angsuranPokok = principal / periodePinjamanMonth;

    return Array.from({ length: periodePinjamanMonth }).map((_, index) => {
      const atMonth = index + 1;
      const angsuranBunga = (saldoPokok * rateDecimal) / 12;
      const jumlahAngsuran = angsuranPokok + angsuranBunga;
      saldoPokok = Math.max(0, saldoPokok - angsuranPokok);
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

  // Annuity (fixed -> floating)
  // Initialize to full principal so a 0-year fixed period starts floating on the full loan.
  let saldoPokokSetelahBungaFix = principal;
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
    const currentBaseLoan = isFixPeriod ? principal : saldoPokokSetelahBungaFix;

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

export interface ExtraPaymentInput {
  extraMonthly: number;
  lumpSumAmount: number;
  lumpSumMonth: number;
}

export interface ExtraPaymentResult {
  rows: AmortizationRow[];
  monthsSaved: number;
  interestSaved: number;
  originalMonths: number;
  newMonths: number;
  originalInterest: number;
  newInterest: number;
}

/**
 * Simulates early payoff by applying extra monthly principal and/or a one-time lump-sum payment.
 */
export function calculateExtraPayment(form: KprForm, extra: ExtraPaymentInput): ExtraPaymentResult {
  const baseline = calculateAmortization(form);
  const originalMonths = baseline.length;
  const originalInterest = baseline.reduce((sum, r) => sum + r.angsuranBunga, 0);

  const extraMonthly = Math.max(0, extra.extraMonthly);
  const lumpSumAmount = Math.max(0, extra.lumpSumAmount);
  const lumpSumMonth = Math.max(1, Math.round(extra.lumpSumMonth));

  if (originalMonths === 0 || (extraMonthly <= 0 && lumpSumAmount <= 0)) {
    return {
      rows: baseline,
      monthsSaved: 0,
      interestSaved: 0,
      originalMonths,
      newMonths: originalMonths,
      originalInterest,
      newInterest: originalInterest,
    };
  }

  const { pinjaman, bungaFix, bungaFloating, per, method } = form;
  const principal = Math.max(0, pinjaman.jumlah);
  let saldoPokok = principal;

  const periodePinjamanMonth = originalMonths;
  const periodeBungaFixMonth = Math.min(
    periodePinjamanMonth,
    Math.max(0, Math.round(yearToMonth({ ...bungaFix, per }))),
  );
  const periodeBungaFloatMonth = Math.max(0, periodePinjamanMonth - periodeBungaFixMonth);

  const rows: AmortizationRow[] = [];

  if (method === "flat") {
    const rateDecimal = percentToDecimal(Math.max(0, bungaFix.percentage));
    const basePokok = principal / periodePinjamanMonth;
    const baseBunga = (principal * rateDecimal) / 12;

    for (let index = 0; index < periodePinjamanMonth && saldoPokok > 0.01; index++) {
      const atMonth = index + 1;
      const angsuranBunga = baseBunga;
      const lump = atMonth === lumpSumMonth ? lumpSumAmount : 0;
      const desiredPokok = basePokok + extraMonthly + lump;
      const angsuranPokok = Math.min(saldoPokok, desiredPokok);
      const jumlahAngsuran = angsuranPokok + angsuranBunga;
      saldoPokok = Math.max(0, saldoPokok - angsuranPokok);

      rows.push({
        atYear: Math.ceil(atMonth / 12),
        atMonth,
        jumlahAngsuran,
        saldoPokok,
        angsuranPokok,
        angsuranBunga,
      });
    }
  } else if (method === "effective") {
    const rateDecimal = percentToDecimal(Math.max(0, bungaFix.percentage));
    const basePokok = principal / periodePinjamanMonth;

    for (let index = 0; index < periodePinjamanMonth && saldoPokok > 0.01; index++) {
      const atMonth = index + 1;
      const angsuranBunga = (saldoPokok * rateDecimal) / 12;
      const lump = atMonth === lumpSumMonth ? lumpSumAmount : 0;
      const desiredPokok = basePokok + extraMonthly + lump;
      const angsuranPokok = Math.min(saldoPokok, desiredPokok);
      const jumlahAngsuran = angsuranPokok + angsuranBunga;
      saldoPokok = Math.max(0, saldoPokok - angsuranPokok);

      rows.push({
        atYear: Math.ceil(atMonth / 12),
        atMonth,
        jumlahAngsuran,
        saldoPokok,
        angsuranPokok,
        angsuranBunga,
      });
    }
  } else {
    // Annuity (fixed -> floating)
    const fixRate = percentToDecimal(bungaFix.percentage);
    const floatRate = percentToDecimal(bungaFloating.percentage);
    const iFix = fixRate / 12;
    const fixPmt =
      iFix > 0
        ? (principal * iFix) / (1 - Math.pow(1 + iFix, -periodePinjamanMonth))
        : principal / periodePinjamanMonth;

    let floatPmt = fixPmt;

    for (let index = 0; index < periodePinjamanMonth && saldoPokok > 0.01; index++) {
      const atMonth = index + 1;
      const isFixPeriod = atMonth <= periodeBungaFixMonth;

      if (atMonth === periodeBungaFixMonth + 1) {
        const iFloat = floatRate / 12;
        const nFloat = Math.max(1, periodeBungaFloatMonth);
        floatPmt =
          iFloat > 0
            ? (saldoPokok * iFloat) / (1 - Math.pow(1 + iFloat, -nFloat))
            : saldoPokok / nFloat;
      }

      const currentRate = isFixPeriod ? fixRate : floatRate;
      const scheduledPmt = isFixPeriod ? fixPmt : floatPmt;
      const angsuranBunga = (saldoPokok * currentRate) / 12;
      const scheduledPokok = Math.max(0, scheduledPmt - angsuranBunga);
      const lump = atMonth === lumpSumMonth ? lumpSumAmount : 0;
      const angsuranPokok = Math.min(saldoPokok, scheduledPokok + extraMonthly + lump);
      const jumlahAngsuran = angsuranPokok + angsuranBunga;

      saldoPokok = Math.max(0, saldoPokok - angsuranPokok);

      rows.push({
        atYear: Math.ceil(atMonth / 12),
        atMonth,
        jumlahAngsuran,
        saldoPokok,
        angsuranPokok,
        angsuranBunga,
      });
    }
  }

  const newMonths = rows.length;
  const newInterest = rows.reduce((sum, r) => sum + r.angsuranBunga, 0);

  return {
    rows,
    monthsSaved: Math.max(0, originalMonths - newMonths),
    interestSaved: Math.max(0, originalInterest - newInterest),
    originalMonths,
    newMonths,
    originalInterest,
    newInterest,
  };
}

/**
 * Estimates maximum affordable loan and asset price using the 30% gross-income DTI rule.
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
