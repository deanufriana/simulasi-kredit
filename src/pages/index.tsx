import { Fragment, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { NumericFormat } from "react-number-format";
import { yearToMonth } from "@/constant/formula";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RangeSlider } from "@/components/ui/range-slider";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Calendar,
  Car,
  Check,
  ChevronDown,
  ChevronRight,
  FileSpreadsheet,
  Home,
  RotateCcw,
  Save,
  Share2,
  Store,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { AmortizationChart } from "@/components/AmortizationChart";
import { ExtraPaymentSection } from "@/components/ExtraPaymentSection";
import { ScenarioComparison } from "@/components/ScenarioComparison";
import { exportKprExcel } from "@/lib/exportExcel";
import {
  DEFAULT_FORM,
  LOAN_TYPE_PRESETS,
  RATE_PRESETS,
  TENOR_PRESETS_MONTHS,
  TENOR_PRESETS_YEARS,
  calculateAmortization,
  calculateYearlyBreakdown,
  estimateEffectiveRateFromFlat,
  normalizeForm,
  parseFormFromSearchParams,
  type InterestMethod,
  type KprForm,
  type LoanType,
  type Scenario,
  type TenorUnit,
} from "@/lib/kpr";
import {
  CURRENCIES,
  CURRENCY_LIST,
  convertFromIdr,
  convertToIdr,
  formatCurrency,
  useFxRates,
  type CurrencyCode,
} from "@/lib/fx";
import { trackEvent } from "@/lib/analytics";
import { idrFormatter } from "@/lib/utils";

const LOAN_TYPE_LIST = Object.values(LOAN_TYPE_PRESETS);

const LOAN_TYPE_META: Record<LoanType, { title: string; hint: string; icon: typeof Home }> = {
  kpr: { title: "KPR", hint: "Properti · Anuitas", icon: Home },
  kendaraan: { title: "Kendaraan", hint: "Mobil/Motor · Flat", icon: Car },
  kta: { title: "KTA", hint: "Multiguna · Flat", icon: Wallet },
  kur: { title: "KUR", hint: "Usaha · Efektif", icon: Store },
};

function formatCompactRp(value: number): string {
  if (value >= 1_000_000_000) {
    const num = value / 1_000_000_000;
    return `Rp ${Number.isInteger(num) ? num : num.toFixed(1)} M`;
  }
  return `Rp ${Math.round(value / 1_000_000)} Jt`;
}

const INTEREST_METHODS: { id: InterestMethod; label: string }[] = [
  { id: "annuity", label: "Anuitas" },
  { id: "flat", label: "Flat" },
  { id: "effective", label: "Efektif" },
];

function Index() {
  const [searchParams] = useSearchParams();

  const [form, setForm] = useState<KprForm>(() => {
    const fromQuery = parseFormFromSearchParams(searchParams);
    if (fromQuery) return fromQuery;

    try {
      const saved = localStorage.getItem("kpr_simulator_form");
      if (saved) {
        return normalizeForm(JSON.parse(saved));
      }
    } catch (e) {
      console.error("Failed to parse saved form", e);
    }
    return DEFAULT_FORM;
  });

  useEffect(() => {
    const fromQuery = parseFormFromSearchParams(searchParams);
    if (fromQuery) {
      setForm(fromQuery);
    }
  }, [searchParams]);

  const loanType: LoanType = form.loanType ?? "kpr";
  const method: InterestMethod = form.method ?? "annuity";
  const activePreset = LOAN_TYPE_PRESETS[loanType];
  const isMonthUnit = form.per === "month";

  // Optional Asset Price + DP calculator mode
  const [showPropertyMode, setShowPropertyMode] = useState(false);
  const [propertyPrice, setPropertyPrice] = useState<number>(() =>
    Math.round(form.pinjaman.jumlah / 0.8),
  );
  const [dpType, setDpType] = useState<"percent" | "nominal">("percent");
  const [dpPercent, setDpPercent] = useState<number>(20);
  const [dpNominal, setDpNominal] = useState<number>(() =>
    Math.round((form.pinjaman.jumlah / 0.8) * 0.2),
  );

  // Analytics tab + expandable yearly rows
  const [activeTab, setActiveTab] = useState<"chart" | "schedule" | "extra">("chart");
  const [expandedYears, setExpandedYears] = useState<Set<number>>(() => new Set());
  const [showDtiWidget, setShowDtiWidget] = useState(false);
  const [monthlyIncome, setMonthlyIncome] = useState(15_000_000);
  const [incomeCurrency, setIncomeCurrency] = useState<CurrencyCode>("IDR");
  const { rates: fxRates, date: fxDate, isFallback: fxFallback } = useFxRates();
  const [copiedLink, setCopiedLink] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");

  useEffect(() => {
    if (!statusMessage) return;
    const timer = window.setTimeout(() => setStatusMessage(""), 3000);
    return () => window.clearTimeout(timer);
  }, [statusMessage]);

  useEffect(() => {
    try {
      localStorage.setItem("kpr_simulator_form", JSON.stringify(form));
    } catch {
      // Ignore storage quota or restricted-mode errors
    }
  }, [form]);

  const [scenarios, setScenarios] = useState<Scenario[]>(() => {
    try {
      const saved = localStorage.getItem("kpr_sim_scenarios");
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [selectedScenarioIds, setSelectedScenarioIds] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [scenarioName, setScenarioName] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem("kpr_sim_scenarios", JSON.stringify(scenarios));
    } catch {
      // Ignore storage quota or restricted-mode errors
    }
  }, [scenarios]);

  const updateField = (
    group: "pinjaman" | "bungaFix" | "bungaFloating",
    name: string,
    raw: string,
  ) => {
    const val = parseFloat(raw) || 0;

    setForm((prev) => {
      const next: KprForm = {
        ...prev,
        pinjaman: { ...prev.pinjaman },
        bungaFix: { ...prev.bungaFix },
        bungaFloating: { ...prev.bungaFloating },
      };

      (next[group] as Record<string, number>)[name] = val;

      const totalTenor = Math.max(0, next.pinjaman.periode);
      const fixTenor = Math.min(totalTenor, Math.max(0, next.bungaFix.periode));
      next.bungaFix.periode = fixTenor;
      next.bungaFloating.periode = Math.max(0, totalTenor - fixTenor);

      return next;
    });
  };

  const handleSelectLoanType = (nextType: LoanType) => {
    const preset = LOAN_TYPE_PRESETS[nextType];
    setForm(structuredClone(preset.defaultForm));
    setShowPropertyMode(false);
    setStatusMessage(`Preset ${preset.label} diterapkan.`);
    trackEvent("Calculator", "Select Loan Type", nextType);
  };

  const handleMethodChange = (nextMethod: InterestMethod) => {
    trackEvent("Calculator", "Select Method", nextMethod);
    setForm((prev) => ({
      ...prev,
      method: nextMethod,
      bungaFix: {
        ...prev.bungaFix,
        periode:
          nextMethod === "annuity"
            ? Math.min(
                prev.pinjaman.periode,
                prev.bungaFix.periode || (prev.per === "month" ? 36 : 3),
              )
            : prev.pinjaman.periode,
      },
      bungaFloating: {
        ...prev.bungaFloating,
        periode:
          nextMethod === "annuity"
            ? Math.max(
                0,
                prev.pinjaman.periode -
                  Math.min(
                    prev.pinjaman.periode,
                    prev.bungaFix.periode || (prev.per === "month" ? 36 : 3),
                  ),
              )
            : 0,
      },
    }));
  };

  const handleTenorUnitChange = (nextUnit: TenorUnit) => {
    if (form.per === nextUnit) return;
    setForm((prev) => {
      const nextPeriode =
        nextUnit === "month"
          ? Math.max(1, Math.round(prev.pinjaman.periode * 12))
          : Math.max(1, Math.round(prev.pinjaman.periode / 12));
      const nextFix =
        nextUnit === "month"
          ? Math.min(nextPeriode, Math.round(prev.bungaFix.periode * 12))
          : Math.min(nextPeriode, Math.round(prev.bungaFix.periode / 12));
      return {
        ...prev,
        per: nextUnit,
        pinjaman: { ...prev.pinjaman, periode: nextPeriode },
        bungaFix: { ...prev.bungaFix, periode: nextFix },
        bungaFloating: {
          ...prev.bungaFloating,
          periode: Math.max(0, nextPeriode - nextFix),
        },
      };
    });
  };

  const syncLoanFromProperty = (nextPrice: number, nextDpNominal: number) => {
    const loan = Math.max(0, Math.round(nextPrice - nextDpNominal));
    setForm((prev) => ({
      ...prev,
      pinjaman: { ...prev.pinjaman, jumlah: loan },
    }));
  };

  const handlePropertyPriceChange = (rawVal: string) => {
    const price = parseFloat(rawVal) || 0;
    setPropertyPrice(price);
    const nextDp = dpType === "percent" ? Math.round((price * dpPercent) / 100) : dpNominal;
    if (dpType === "percent") setDpNominal(nextDp);
    syncLoanFromProperty(price, nextDp);
  };

  const handleDpChange = (rawVal: string) => {
    const val = parseFloat(rawVal) || 0;
    if (dpType === "percent") {
      const clamped = Math.min(100, Math.max(0, val));
      setDpPercent(clamped);
      const nextDp = Math.round((propertyPrice * clamped) / 100);
      setDpNominal(nextDp);
      syncLoanFromProperty(propertyPrice, nextDp);
    } else {
      setDpNominal(val);
      const nextPct = propertyPrice > 0 ? Math.round((val / propertyPrice) * 1000) / 10 : 0;
      setDpPercent(nextPct);
      syncLoanFromProperty(propertyPrice, val);
    }
  };

  const applyTenorPreset = (tenor: number) => {
    setForm((prev) => {
      const fixTenor = Math.min(tenor, prev.bungaFix.periode);
      return {
        ...prev,
        pinjaman: { ...prev.pinjaman, periode: tenor },
        bungaFix: { ...prev.bungaFix, periode: fixTenor },
        bungaFloating: { ...prev.bungaFloating, periode: Math.max(0, tenor - fixTenor) },
      };
    });
  };

  const applyRatePreset = (fixRate: number, fixYears: number, floatRate: number) => {
    setForm((prev) => {
      const targetFix = prev.per === "month" ? fixYears * 12 : fixYears;
      const clampedFix = Math.min(prev.pinjaman.periode, targetFix);
      return {
        ...prev,
        bungaFix: { ...prev.bungaFix, percentage: fixRate, periode: clampedFix },
        bungaFloating: {
          ...prev.bungaFloating,
          percentage: floatRate,
          periode: Math.max(0, prev.pinjaman.periode - clampedFix),
        },
      };
    });
  };

  const handleReset = () => {
    setForm(DEFAULT_FORM);
    setPropertyPrice(Math.round(DEFAULT_FORM.pinjaman.jumlah / 0.8));
    setDpPercent(20);
    setDpNominal(Math.round((DEFAULT_FORM.pinjaman.jumlah / 0.8) * 0.2));
    localStorage.removeItem("kpr_simulator_form");
    setStatusMessage("Simulasi diatur ulang ke nilai awal.");
  };

  const handleCopyShareLink = async () => {
    const params = new URLSearchParams({
      type: loanType,
      method,
      jumlah: String(form.pinjaman.jumlah),
      per: isMonthUnit ? "month" : "year",
      tenor: String(form.pinjaman.periode),
      fixRate: String(form.bungaFix.percentage),
      fixTenor: String(form.bungaFix.periode),
      floatRate: String(form.bungaFloating.percentage),
    });
    const url = `${window.location.origin}${window.location.pathname}#/?${params.toString()}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setStatusMessage("Tautan simulasi berhasil disalin ke clipboard.");
      trackEvent("Calculator", "Share Link", loanType);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      setStatusMessage("Gagal menyalin tautan.");
    }
  };

  const tableAngsuran = useMemo(() => calculateAmortization(form), [form]);

  const fixMonthsCount = useMemo(
    () =>
      method === "annuity"
        ? Math.round(yearToMonth({ ...form.bungaFix, per: form.per }))
        : tableAngsuran.length,
    [method, form.bungaFix, form.per, tableAngsuran.length],
  );

  const yearlyBreakdown = useMemo(
    () => calculateYearlyBreakdown(tableAngsuran, fixMonthsCount),
    [tableAngsuran, fixMonthsCount],
  );

  const totalBungaYangDibayar = useMemo(
    () => tableAngsuran.reduce((prev, curr) => prev + curr.angsuranBunga, 0),
    [tableAngsuran],
  );

  const totalBayar = form.pinjaman.jumlah + totalBungaYangDibayar;

  const firstInstallment = tableAngsuran[0]?.jumlahAngsuran || 0;
  const lastInstallment = tableAngsuran[tableAngsuran.length - 1]?.jumlahAngsuran || 0;
  const hasFloatingPhase = method === "annuity" && fixMonthsCount < tableAngsuran.length;
  const floatingInstallment = hasFloatingPhase
    ? tableAngsuran[fixMonthsCount]?.jumlahAngsuran || 0
    : firstInstallment;
  const installmentDelta = floatingInstallment - firstInstallment;
  const installmentDeltaPct =
    firstInstallment > 0 ? (installmentDelta / firstInstallment) * 100 : 0;

  const equivalentEffectiveRate = useMemo(() => {
    if (method !== "flat") return 0;
    return estimateEffectiveRateFromFlat(form.bungaFix.percentage, tableAngsuran.length);
  }, [method, form.bungaFix.percentage, tableAngsuran.length]);

  const handleSaveScenario = () => {
    if (!scenarioName.trim()) return;

    const newScenario: Scenario = {
      id: crypto.randomUUID(),
      name: scenarioName,
      form: structuredClone(form),
      results: {
        installment: firstInstallment,
        totalInterest: totalBungaYangDibayar,
        totalPayment: totalBayar,
      },
    };

    setScenarios([...scenarios, newScenario]);
    setStatusMessage(`Skenario "${scenarioName}" disimpan.`);
    trackEvent("Scenario", "Save", loanType);
    setScenarioName("");
    setIsSaving(false);
  };

  const handleLoadScenario = (scenario: Scenario) => {
    setForm(normalizeForm(scenario.form));
    setShowPropertyMode(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
    setStatusMessage(`Skenario "${scenario.name}" dimuat.`);
  };

  const handleDeleteScenario = (id: string) => {
    setScenarios(scenarios.filter((s) => s.id !== id));
    setSelectedScenarioIds(selectedScenarioIds.filter((sid) => sid !== id));
  };

  const toggleComparison = (id: string) => {
    setSelectedScenarioIds((prev) => {
      const isAdding = !prev.includes(id);
      if (isAdding) {
        trackEvent("Scenario", "Compare", loanType);
      }
      return isAdding ? [...prev, id] : prev.filter((sid) => sid !== id);
    });
  };

  const handleExportExcel = async () => {
    trackEvent("Calculator", "Export Excel", loanType);
    await exportKprExcel(form, tableAngsuran, fixMonthsCount);
  };

  const tenorPresets = isMonthUnit ? TENOR_PRESETS_MONTHS : TENOR_PRESETS_YEARS;

  const upfrontFeeRate = loanType === "kpr" ? 0.06 : 0.03;
  const estimatedUpfrontFees = Math.round(propertyPrice * upfrontFeeRate);
  const totalUpfrontCash = dpNominal + estimatedUpfrontFees;

  const monthlyIncomeIdr = useMemo(
    () => convertToIdr(monthlyIncome, incomeCurrency, fxRates),
    [monthlyIncome, incomeCurrency, fxRates],
  );
  const dtiFixedPct = monthlyIncomeIdr > 0 ? (firstInstallment / monthlyIncomeIdr) * 100 : 0;
  const dtiFloatingPct = monthlyIncomeIdr > 0 ? (floatingInstallment / monthlyIncomeIdr) * 100 : 0;

  const handleIncomeCurrencyChange = (nextCurrency: CurrencyCode) => {
    if (nextCurrency === incomeCurrency) return;
    trackEvent("DTI", "Select Currency", nextCurrency);
    const currentIdr = convertToIdr(monthlyIncome, incomeCurrency, fxRates);
    const converted = convertFromIdr(currentIdr, nextCurrency, fxRates);
    const rounded =
      nextCurrency === "IDR"
        ? Math.round(converted / 500_000) * 500_000
        : Math.round(converted / 50) * 50;
    setIncomeCurrency(nextCurrency);
    setMonthlyIncome(Math.max(0, rounded));
  };

  const toggleYearExpanded = (year: number) => {
    setExpandedYears((prev) => {
      const next = new Set(prev);
      if (next.has(year)) {
        next.delete(year);
      } else {
        next.add(year);
      }
      return next;
    });
  };

  const handleSelectYearFromChart = (year: number) => {
    setActiveTab("schedule");
    setExpandedYears((prev) => {
      const next = new Set(prev);
      next.add(year);
      return next;
    });
    window.setTimeout(() => {
      document.getElementById(`year-row-${year}`)?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }, 50);
  };

  const getDtiStatus = (pct: number) => {
    if (pct <= 30) {
      return {
        label: "Aman (≤30%)",
        badgeClass: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
        barClass: "bg-emerald-500",
      };
    }
    if (pct <= 40) {
      return {
        label: "Hati-hati (30–40%)",
        badgeClass: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
        barClass: "bg-amber-500",
      };
    }
    return {
      label: "Berat (>40%)",
      badgeClass: "bg-destructive/15 text-destructive",
      barClass: "bg-destructive",
    };
  };

  const dtiStatus = getDtiStatus(hasFloatingPhase ? dtiFloatingPct : dtiFixedPct);

  const allYearsExpanded =
    yearlyBreakdown.length > 0 && yearlyBreakdown.every((y) => expandedYears.has(y.year));

  const toggleAllYears = () => {
    if (allYearsExpanded) {
      setExpandedYears(new Set());
    } else {
      setExpandedYears(new Set(yearlyBreakdown.map((y) => y.year)));
    }
  };

  return (
    <div className="container py-4 sm:py-6 pb-20 lg:pb-6 space-y-5 sm:space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
          Simulasi Kredit &amp; Cicilan
        </h1>
        <p className="hidden sm:block text-sm text-muted-foreground leading-relaxed">
          Hitung estimasi cicilan KPR, kendaraan, KTA, dan pinjaman usaha secara instan.
        </p>
      </div>

      {statusMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-4 right-4 z-50 rounded-md border bg-card px-4 py-2.5 text-xs font-semibold text-foreground shadow-sm animate-in fade-in slide-in-from-bottom-2 duration-200"
        >
          {statusMessage}
        </div>
      )}

      {/* Unified Card: Attached Loan Preset Tabs + Split Panel */}
      <div className="border bg-card rounded-lg overflow-hidden">
        <div
          role="tablist"
          aria-label="Jenis pinjaman"
          className="grid grid-cols-2 sm:grid-cols-4 border-b gap-px bg-border"
        >
          {LOAN_TYPE_LIST.map((preset) => {
            const meta = LOAN_TYPE_META[preset.id];
            const Icon = meta.icon;
            const isActive = loanType === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleSelectLoanType(preset.id)}
                className={`px-3 sm:px-4 py-2.5 sm:py-3 text-left transition-colors flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary ${
                  isActive
                    ? "bg-card text-foreground border-b-2 border-primary"
                    : "bg-muted text-muted-foreground hover:text-foreground hover:bg-muted/80"
                }`}
              >
                <div
                  className={`h-8 w-8 rounded-md flex items-center justify-center shrink-0 transition-colors ${
                    isActive ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold leading-tight truncate">
                    {meta.title}
                  </p>
                  <p className="text-[11px] text-muted-foreground leading-tight truncate mt-0.5">
                    {meta.hint}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-border">
          {/* Left Column: Inputs */}
          <div className="lg:col-span-7 p-4 sm:p-5 space-y-4">
            <div className="min-h-11 flex items-center justify-between gap-3 flex-wrap pb-3 border-b">
              <div className="flex items-center gap-3 flex-wrap">
                <h2 className="text-base font-bold">Parameter Pinjaman</h2>
                <div
                  className="inline-flex rounded-md bg-muted/70 p-0.5 text-[11px] font-medium"
                  role="group"
                  aria-label="Metode perhitungan bunga"
                >
                  {INTEREST_METHODS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleMethodChange(m.id)}
                      className={`min-h-7 px-2 py-0.5 rounded-sm transition-colors ${
                        method === m.id
                          ? "bg-card text-foreground font-semibold"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {activePreset.showDpOption && (
                <button
                  type="button"
                  onClick={() => {
                    const next = !showPropertyMode;
                    setShowPropertyMode(next);
                    if (next) {
                      const estPrice = Math.round(
                        form.pinjaman.jumlah / (1 - dpPercent / 100 || 0.8),
                      );
                      setPropertyPrice(estPrice);
                      setDpNominal(Math.max(0, estPrice - form.pinjaman.jumlah));
                    }
                  }}
                  aria-expanded={showPropertyMode}
                  className="text-xs font-semibold text-primary hover:underline underline-offset-4"
                >
                  {showPropertyMode
                    ? "Tutup hitung DP"
                    : `+ Hitung dari ${activePreset.assetLabel.toLowerCase()} & DP`}
                </button>
              )}
            </div>

            <div className="space-y-4">
              {showPropertyMode && activePreset.showDpOption && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-md bg-muted/35 border">
                  <div className="space-y-1.5">
                    <div className="h-7 flex items-center justify-between">
                      <Label htmlFor="propertyPrice" className="text-xs font-semibold">
                        {activePreset.assetLabel}
                      </Label>
                    </div>
                    <NumericFormat
                      id="propertyPrice"
                      customInput={Input}
                      className="h-10 text-sm font-semibold bg-background tabular-nums"
                      value={propertyPrice}
                      prefix="Rp "
                      allowNegative={false}
                      thousandSeparator="."
                      decimalSeparator=","
                      onValueChange={(values) => handlePropertyPriceChange(values.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <div className="h-7 flex items-center justify-between">
                      <Label htmlFor="dpInput" className="text-xs font-semibold">
                        Uang Muka (DP)
                      </Label>
                      <div className="inline-flex rounded-md border overflow-hidden text-xs font-bold">
                        <button
                          type="button"
                          onClick={() => setDpType("percent")}
                          className={`h-7 px-2.5 transition-colors ${
                            dpType === "percent"
                              ? "bg-primary text-primary-foreground"
                              : "text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          %
                        </button>
                        <button
                          type="button"
                          onClick={() => setDpType("nominal")}
                          className={`h-7 px-2.5 transition-colors ${
                            dpType === "nominal"
                              ? "bg-primary text-primary-foreground"
                              : "text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          Rp
                        </button>
                      </div>
                    </div>
                    <NumericFormat
                      id="dpInput"
                      customInput={Input}
                      className="h-10 text-sm font-semibold bg-background tabular-nums"
                      value={dpType === "percent" ? dpPercent : dpNominal}
                      prefix={dpType === "nominal" ? "Rp " : undefined}
                      suffix={dpType === "percent" ? " %" : undefined}
                      allowNegative={false}
                      thousandSeparator={dpType === "nominal" ? "." : undefined}
                      decimalSeparator=","
                      decimalScale={dpType === "percent" ? 1 : 0}
                      onValueChange={(values) => handleDpChange(values.value)}
                    />
                  </div>
                  <div className="sm:col-span-2 pt-2.5 border-t border-border/60 flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
                    <div className="text-muted-foreground">
                      <span>DP: </span>
                      <strong className="text-foreground">{idrFormatter.format(dpNominal)}</strong>
                      <span className="mx-1.5">+</span>
                      <span>
                        Est. Biaya Akad &amp; Pajak (~{Math.round(upfrontFeeRate * 100)}%):{" "}
                      </span>
                      <strong className="text-foreground">
                        {idrFormatter.format(estimatedUpfrontFees)}
                      </strong>
                    </div>
                    <div className="font-semibold text-primary">
                      Total Dana Awal: {idrFormatter.format(totalUpfrontCash)}
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                <div className="space-y-1.5 sm:col-span-7">
                  <div className="h-7 flex items-center justify-between">
                    <Label htmlFor="jumlah" className="text-sm font-semibold">
                      Plafon Pinjaman
                    </Label>
                  </div>
                  <NumericFormat
                    id="jumlah"
                    customInput={Input}
                    className="h-10 text-base font-semibold border border-input bg-background px-3.5 tabular-nums"
                    name="jumlah"
                    value={form.pinjaman.jumlah}
                    prefix="Rp "
                    allowNegative={false}
                    thousandSeparator="."
                    decimalSeparator=","
                    onValueChange={(values) => updateField("pinjaman", "jumlah", values.value)}
                  />
                  <RangeSlider
                    min={5_000_000}
                    max={activePreset.maxLoan}
                    step={activePreset.loanStep}
                    value={form.pinjaman.jumlah}
                    onChange={(val) => updateField("pinjaman", "jumlah", String(val))}
                    ariaLabel="Geser plafon pinjaman"
                    minLabel="Rp 5 Jt"
                    maxLabel={formatCompactRp(activePreset.maxLoan)}
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-5">
                  <div className="h-7 flex items-center justify-between gap-2">
                    <Label htmlFor="periode" className="text-sm font-semibold">
                      Tenor Pinjaman
                    </Label>
                    <div
                      className="inline-flex rounded-md border overflow-hidden text-[11px] font-semibold"
                      role="group"
                      aria-label="Satuan tenor"
                    >
                      <button
                        type="button"
                        onClick={() => handleTenorUnitChange("year")}
                        className={`px-2 py-0.5 transition-colors ${
                          !isMonthUnit
                            ? "bg-primary text-primary-foreground"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        Thn
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTenorUnitChange("month")}
                        className={`px-2 py-0.5 transition-colors ${
                          isMonthUnit
                            ? "bg-primary text-primary-foreground"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        Bln
                      </button>
                    </div>
                  </div>
                  <div className="relative">
                    <Calendar
                      className="absolute left-3 top-3 h-4 w-4 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <NumericFormat
                      id="periode"
                      customInput={Input}
                      className="pl-9 h-10 text-sm font-semibold border border-input bg-background tabular-nums"
                      value={form.pinjaman.periode}
                      name="periode"
                      allowNegative={false}
                      suffix={isMonthUnit ? " Bulan" : " Tahun"}
                      onValueChange={(values) => updateField("pinjaman", "periode", values.value)}
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {tenorPresets.map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => applyTenorPreset(val)}
                        className={`min-h-9 sm:min-h-8 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                          form.pinjaman.periode === val
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {val} {isMonthUnit ? "Bln" : "Thn"}
                      </button>
                    ))}
                  </div>
                </div>

                {method === "annuity" ? (
                  <>
                    <div className="space-y-1.5 sm:col-span-4">
                      <Label htmlFor="fixRate" className="text-sm font-semibold">
                        Bunga Fixed
                      </Label>
                      <NumericFormat
                        id="fixRate"
                        customInput={Input}
                        className="h-10 text-sm font-medium px-3.5 border border-input bg-background tabular-nums"
                        name="percentage"
                        value={form.bungaFix.percentage}
                        suffix=" %"
                        allowNegative={false}
                        decimalScale={2}
                        onValueChange={(values) =>
                          updateField("bungaFix", "percentage", values.value)
                        }
                      />
                    </div>

                    <div className="space-y-1.5 sm:col-span-4">
                      <Label htmlFor="fixPeriode" className="text-sm font-semibold">
                        Masa Fixed
                      </Label>
                      <NumericFormat
                        id="fixPeriode"
                        customInput={Input}
                        className="h-10 text-sm font-medium px-3.5 border border-input bg-background tabular-nums"
                        value={form.bungaFix.periode}
                        name="periode"
                        allowNegative={false}
                        suffix={isMonthUnit ? " Bulan" : " Tahun"}
                        onValueChange={(values) => updateField("bungaFix", "periode", values.value)}
                      />
                      <p className="text-[11px] text-muted-foreground tabular-nums">
                        Sisa {form.bungaFloating.periode} {isMonthUnit ? "bln" : "thn"} bunga
                        floating
                      </p>
                    </div>

                    <div className="space-y-1.5 sm:col-span-4">
                      <Label htmlFor="floatRate" className="text-sm font-semibold">
                        Bunga Floating
                      </Label>
                      <NumericFormat
                        id="floatRate"
                        customInput={Input}
                        className="h-10 text-sm font-medium px-3.5 border border-input bg-background tabular-nums"
                        name="percentage"
                        value={form.bungaFloating.percentage}
                        suffix=" %"
                        allowNegative={false}
                        decimalScale={2}
                        onValueChange={(values) =>
                          updateField("bungaFloating", "percentage", values.value)
                        }
                      />
                      <RangeSlider
                        min={0}
                        max={20}
                        step={0.25}
                        value={form.bungaFloating.percentage}
                        onChange={(val) => updateField("bungaFloating", "percentage", String(val))}
                        ariaLabel="Geser bunga floating"
                        minLabel="0%"
                        maxLabel="20%"
                      />
                    </div>
                  </>
                ) : (
                  <div className="space-y-2 sm:col-span-12">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <Label htmlFor="fixRate" className="text-sm font-semibold">
                        Suku Bunga / Tahun ({method === "flat" ? "Flat" : "Efektif"})
                      </Label>
                      {method === "flat" && equivalentEffectiveRate > 0 && (
                        <span className="text-xs font-medium text-muted-foreground tabular-nums">
                          Setara ~{equivalentEffectiveRate.toFixed(1)}% bunga efektif/tahun
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                      <div className="sm:col-span-4">
                        <NumericFormat
                          id="fixRate"
                          customInput={Input}
                          className="h-10 text-sm font-medium px-3.5 border border-input bg-background tabular-nums"
                          name="percentage"
                          value={form.bungaFix.percentage}
                          suffix=" %"
                          allowNegative={false}
                          decimalScale={2}
                          onValueChange={(values) =>
                            updateField("bungaFix", "percentage", values.value)
                          }
                        />
                      </div>
                      <div className="sm:col-span-8">
                        <RangeSlider
                          min={0}
                          max={25}
                          step={0.25}
                          value={form.bungaFix.percentage}
                          onChange={(val) => updateField("bungaFix", "percentage", String(val))}
                          ariaLabel="Geser suku bunga tahunan"
                          minLabel="0%"
                          maxLabel="25%"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {method === "annuity" && (
                <div className="flex items-center gap-2 flex-wrap pt-2 border-t">
                  <span className="text-xs font-semibold text-muted-foreground mr-1">Preset:</span>
                  {RATE_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() =>
                        applyRatePreset(preset.fixRate, preset.fixYears, preset.floatRate)
                      }
                      className="min-h-9 sm:min-h-8 px-3 py-1 rounded-md text-xs font-medium bg-muted/60 hover:bg-muted text-foreground transition-colors"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Flat Live Result Ledger */}
          <div
            id="ringkasan-cicilan"
            className="lg:col-span-5 p-4 sm:p-5 bg-muted/20 flex flex-col justify-between space-y-4 scroll-mt-16"
          >
            <div className="space-y-3.5">
              <div className="min-h-11 flex items-center justify-between pb-3 border-b">
                <h2 className="text-sm font-semibold text-foreground">Ringkasan Cicilan</h2>
                {method === "annuity" && (
                  <span className="text-[11px] font-medium text-muted-foreground tabular-nums">
                    {form.bungaFix.periode} {isMonthUnit ? "bln" : "thn"} fixed
                    {hasFloatingPhase
                      ? ` → ${form.bungaFloating.periode} ${isMonthUnit ? "bln" : "thn"} floating`
                      : ""}
                  </span>
                )}
              </div>

              {method === "annuity" ? (
                <div className="space-y-2.5">
                  <div className="p-3.5 rounded-md bg-background border space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-medium text-muted-foreground">
                        {hasFloatingPhase ? "Cicilan Masa Fixed / bulan" : "Cicilan Tetap / bulan"}
                      </p>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-primary/10 text-primary tabular-nums">
                        {form.bungaFix.percentage}%
                      </span>
                    </div>
                    <p className="text-2xl sm:text-3xl font-bold tracking-tight text-primary tabular-nums">
                      {idrFormatter.format(firstInstallment)}
                    </p>
                  </div>

                  {hasFloatingPhase && (
                    <div className="p-3 rounded-md bg-background border flex items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <p className="text-xs font-medium text-muted-foreground">
                          Estimasi Floating / bulan
                        </p>
                        <div className="flex items-baseline gap-2 flex-wrap">
                          <p
                            className={`text-lg font-bold tabular-nums ${
                              installmentDelta > 0
                                ? "text-amber-600 dark:text-amber-400"
                                : "text-primary"
                            }`}
                          >
                            {idrFormatter.format(floatingInstallment)}
                          </p>
                          {Math.abs(installmentDelta) >= 1 && (
                            <span
                              className={`text-[11px] font-semibold tabular-nums ${
                                installmentDelta > 0
                                  ? "text-amber-600 dark:text-amber-400"
                                  : "text-primary"
                              }`}
                            >
                              ({installmentDelta > 0 ? "+" : ""}
                              {installmentDeltaPct.toFixed(1)}%)
                            </span>
                          )}
                        </div>
                      </div>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-amber-500/10 text-amber-700 dark:text-amber-300 tabular-nums shrink-0">
                        {form.bungaFloating.percentage}%
                      </span>
                    </div>
                  )}
                </div>
              ) : method === "effective" ? (
                <div className="space-y-2.5">
                  <div className="p-3.5 rounded-md bg-background border space-y-1">
                    <p className="text-xs font-medium text-muted-foreground">Cicilan Bulan 1</p>
                    <p className="text-2xl sm:text-3xl font-bold tracking-tight text-primary tabular-nums">
                      {idrFormatter.format(firstInstallment)}
                    </p>
                  </div>
                  <div className="p-3 rounded-md bg-background border flex items-center justify-between">
                    <p className="text-xs font-medium text-muted-foreground">Bulan Terakhir</p>
                    <p className="text-base font-bold text-foreground tabular-nums">
                      {idrFormatter.format(lastInstallment)}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-md bg-background border space-y-1">
                  <p className="text-xs font-medium text-muted-foreground">Cicilan Tetap / bulan</p>
                  <p className="text-2xl sm:text-3xl font-bold tracking-tight text-primary tabular-nums">
                    {idrFormatter.format(firstInstallment)}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4 pt-3 border-t">
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-1">
                    Estimasi Total Bayar
                  </p>
                  <p className="text-base font-bold tracking-tight tabular-nums text-foreground">
                    {idrFormatter.format(totalBayar)}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-1">Total Bunga</p>
                  <p className="text-base font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                    {idrFormatter.format(totalBungaYangDibayar)}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5 pt-1">
                <div className="flex justify-between text-xs font-medium text-muted-foreground tabular-nums">
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="h-2 w-2 rounded-xs bg-primary inline-block"
                      aria-hidden="true"
                    />
                    Pokok{" "}
                    {totalBayar > 0 ? Math.round((form.pinjaman.jumlah / totalBayar) * 100) : 0}%
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="h-2 w-2 rounded-xs bg-amber-500 inline-block"
                      aria-hidden="true"
                    />
                    Bunga{" "}
                    {totalBayar > 0 ? Math.round((totalBungaYangDibayar / totalBayar) * 100) : 0}%
                  </span>
                </div>
                <div className="flex h-2 w-full bg-muted rounded-sm overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all duration-500 ease-out"
                    style={{
                      width: `${totalBayar > 0 ? (form.pinjaman.jumlah / totalBayar) * 100 : 0}%`,
                    }}
                  />
                  <div
                    className="h-full bg-amber-500 transition-all duration-500 ease-out"
                    style={{
                      width: `${totalBayar > 0 ? (totalBungaYangDibayar / totalBayar) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Inline DTI / Affordability Check */}
            <div className="pt-3 border-t space-y-2.5">
              <button
                type="button"
                onClick={() => setShowDtiWidget((prev) => !prev)}
                aria-expanded={showDtiWidget}
                className="w-full flex items-center justify-between text-xs font-semibold text-foreground hover:text-primary transition-colors"
              >
                <span>Cek Rasio Cicilan terhadap Gaji (DTI)</span>
                <span className="text-primary">{showDtiWidget ? "Tutup" : "Buka"}</span>
              </button>

              {showDtiWidget && (
                <div className="p-3 rounded-md bg-background border space-y-2.5 animate-in fade-in slide-in-from-top-1 duration-200">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <Label htmlFor="inlineIncome" className="text-[11px] font-semibold">
                        Penghasilan Bersih / Bulan
                      </Label>
                      <select
                        aria-label="Mata uang penghasilan"
                        value={incomeCurrency}
                        onChange={(e) => handleIncomeCurrencyChange(e.target.value as CurrencyCode)}
                        className="h-6 rounded border border-input bg-background px-1.5 text-[11px] font-semibold text-foreground"
                      >
                        {CURRENCY_LIST.map((code) => (
                          <option key={code} value={code}>
                            {code}
                          </option>
                        ))}
                      </select>
                    </div>
                    <NumericFormat
                      id="inlineIncome"
                      customInput={Input}
                      className="h-9 text-xs font-semibold bg-background tabular-nums"
                      value={monthlyIncome}
                      prefix={CURRENCIES[incomeCurrency].prefix}
                      allowNegative={false}
                      thousandSeparator="."
                      decimalSeparator=","
                      onValueChange={(values) => setMonthlyIncome(values.floatValue ?? 0)}
                    />
                    {incomeCurrency !== "IDR" && (
                      <p className="text-[11px] text-primary font-medium tabular-nums">
                        ≈ {idrFormatter.format(monthlyIncomeIdr)} (1 {incomeCurrency} ={" "}
                        {idrFormatter.format(fxRates[incomeCurrency])} ·{" "}
                        {fxFallback ? "estimasi" : (fxDate ?? "")})
                      </p>
                    )}
                  </div>

                  {monthlyIncomeIdr > 0 && (
                    <div className="space-y-1.5 text-xs tabular-nums">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-muted-foreground">
                          {hasFloatingPhase
                            ? `Fixed ${dtiFixedPct.toFixed(1)}% · Floating ${dtiFloatingPct.toFixed(1)}%`
                            : `Rasio Cicilan: ${dtiFixedPct.toFixed(1)}%`}
                        </span>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded ${dtiStatus.badgeClass}`}
                        >
                          {dtiStatus.label}
                        </span>
                      </div>
                      {incomeCurrency !== "IDR" && (
                        <p className="text-[11px] text-muted-foreground">
                          Cicilan ≈{" "}
                          {formatCurrency(
                            convertFromIdr(firstInstallment, incomeCurrency, fxRates),
                            incomeCurrency,
                          )}{" "}
                          / bln
                        </p>
                      )}
                      <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${dtiStatus.barClass}`}
                          style={{
                            width: `${Math.min(100, hasFloatingPhase ? dtiFloatingPct : dtiFixedPct)}%`,
                          }}
                        />
                      </div>
                      <Link
                        to="/jangkauan"
                        className="inline-block text-[11px] font-semibold text-primary hover:underline underline-offset-2 pt-0.5"
                      >
                        Hitung jangkauan maksimal lengkap →
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Primary Actions in Summary Footer */}
            <div className="pt-3 border-t flex items-center justify-between gap-2 flex-wrap">
              {isSaving ? (
                <div className="flex items-center gap-1.5 w-full animate-in slide-in-from-right-2 duration-200">
                  <Input
                    className="h-9 flex-1 text-xs font-semibold bg-background"
                    placeholder="Nama skenario..."
                    aria-label="Nama skenario"
                    value={scenarioName}
                    onChange={(e) => setScenarioName(e.target.value)}
                    autoFocus
                    onKeyDown={(e) => e.key === "Enter" && handleSaveScenario()}
                  />
                  <Button
                    size="sm"
                    className="h-9 px-2.5"
                    onClick={handleSaveScenario}
                    aria-label="Simpan skenario"
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-9 px-2 text-xs"
                    onClick={() => setIsSaving(false)}
                  >
                    Batal
                  </Button>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-9 px-2.5 text-xs font-semibold gap-1.5"
                      onClick={() => setIsSaving(true)}
                    >
                      <Save className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                      Simpan
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-9 w-9 text-muted-foreground hover:text-primary"
                      onClick={handleCopyShareLink}
                      aria-label="Salin tautan simulasi"
                      title="Salin tautan simulasi"
                    >
                      {copiedLink ? (
                        <Check className="h-4 w-4 text-emerald-500" aria-hidden="true" />
                      ) : (
                        <Share2 className="h-4 w-4" aria-hidden="true" />
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-9 w-9 text-muted-foreground hover:text-destructive"
                      onClick={handleReset}
                      aria-label="Atur ulang simulasi"
                      title="Atur ulang simulasi"
                    >
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    className="h-9 px-3 gap-1.5 text-xs font-semibold"
                    onClick={handleExportExcel}
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    Export Excel
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Unified Tabbed Analytics Card */}
      <Card className="border bg-card overflow-hidden">
        <div
          role="tablist"
          aria-label="Analisis simulasi kredit"
          className="flex items-center justify-between gap-2 px-3 sm:px-4 pt-2.5 border-b bg-muted/20 overflow-x-auto"
        >
          <div className="flex items-center gap-1">
            {(
              [
                { id: "chart", short: "Grafik", extra: "" },
                { id: "schedule", short: "Jadwal", extra: " Angsuran" },
                { id: "extra", short: "Pelunasan", extra: " Dipercepat" },
              ] as const
            ).map((tab) => {
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => {
                    setActiveTab(tab.id);
                    trackEvent("Calculator", "Switch Tab", tab.id);
                  }}
                  className={`px-3 py-2 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap -mb-px ${
                    isSelected
                      ? "border-primary text-foreground"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {tab.short}
                  {tab.extra && <span className="hidden sm:inline">{tab.extra}</span>}
                </button>
              );
            })}
          </div>
          {activeTab === "schedule" && yearlyBreakdown.length > 0 && (
            <button
              type="button"
              onClick={toggleAllYears}
              className="text-xs font-semibold text-primary hover:underline underline-offset-4 shrink-0 pb-2"
            >
              {allYearsExpanded ? "Tutup Semua" : "Buka Semua"}
            </button>
          )}
        </div>

        {activeTab === "chart" && (
          <AmortizationChart
            embedded
            data={yearlyBreakdown}
            formatter={idrFormatter}
            onSelectYear={handleSelectYearFromChart}
          />
        )}

        {activeTab === "schedule" &&
          (tableAngsuran.length === 0 || form.pinjaman.jumlah <= 0 ? (
            <div className="p-8 text-center space-y-3">
              <p className="text-sm text-muted-foreground">
                Masukkan plafon pinjaman dan tenor lebih dari 0 untuk melihat jadwal angsuran.
              </p>
              <Button variant="outline" size="sm" onClick={handleReset}>
                Gunakan Nilai Awal
              </Button>
            </div>
          ) : (
            <div
              tabIndex={0}
              role="region"
              aria-label="Tabel Jadwal Angsuran Kredit"
              className="max-h-[440px] overflow-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Table>
                <TableHeader className="sticky top-0 bg-card z-10 border-b">
                  <TableRow className="hover:bg-transparent border-none">
                    <TableHead
                      scope="col"
                      className="w-28 text-center px-4 text-xs font-semibold text-muted-foreground"
                    >
                      Tahun
                    </TableHead>
                    <TableHead
                      scope="col"
                      className="text-right px-4 text-xs font-semibold text-muted-foreground"
                    >
                      Total Angsuran
                    </TableHead>
                    <TableHead
                      scope="col"
                      className="text-right px-4 text-xs font-semibold text-muted-foreground"
                    >
                      Pokok
                    </TableHead>
                    <TableHead
                      scope="col"
                      className="text-right px-4 text-xs font-semibold text-muted-foreground"
                    >
                      Bunga
                    </TableHead>
                    <TableHead
                      scope="col"
                      className="text-right px-4 text-xs font-semibold text-muted-foreground"
                    >
                      Sisa Pinjaman
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {yearlyBreakdown.map((item) => {
                    const isExpanded = expandedYears.has(item.year);
                    const yearMonths = isExpanded
                      ? tableAngsuran.filter((m) => m.atYear === item.year)
                      : [];

                    return (
                      <Fragment key={item.year}>
                        <TableRow
                          id={`year-row-${item.year}`}
                          onClick={() => toggleYearExpanded(item.year)}
                          className="cursor-pointer hover:bg-muted/40 transition-colors"
                        >
                          <TableCell className="text-center px-4 py-2">
                            <div className="flex flex-col items-center gap-1">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleYearExpanded(item.year);
                                }}
                                aria-expanded={isExpanded}
                                className="inline-flex items-center gap-1 font-bold tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
                              >
                                {isExpanded ? (
                                  <ChevronDown
                                    className="h-3.5 w-3.5 text-primary"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <ChevronRight
                                    className="h-3.5 w-3.5 text-muted-foreground"
                                    aria-hidden="true"
                                  />
                                )}
                                Thn {item.year}
                              </button>
                              {method === "annuity" && (
                                <span
                                  className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${
                                    item.phase === "fixed"
                                      ? "bg-primary/10 text-primary"
                                      : item.phase === "mixed"
                                        ? "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400"
                                        : "bg-muted text-muted-foreground"
                                  }`}
                                >
                                  {item.phase === "fixed"
                                    ? "Fixed"
                                    : item.phase === "mixed"
                                      ? "Transisi"
                                      : "Floating"}
                                </span>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-right px-4 font-mono font-bold text-primary text-xs sm:text-sm py-2 tabular-nums">
                            {idrFormatter.format(item.totalAngsuran)}
                          </TableCell>
                          <TableCell className="text-right px-4 font-mono text-muted-foreground font-medium text-xs sm:text-sm py-2 tabular-nums">
                            {idrFormatter.format(item.totalPokok)}
                          </TableCell>
                          <TableCell className="text-right px-4 font-mono text-amber-600 dark:text-amber-400 font-medium text-xs sm:text-sm py-2 tabular-nums">
                            {idrFormatter.format(item.totalBunga)}
                          </TableCell>
                          <TableCell className="text-right px-4 font-mono text-xs sm:text-sm font-semibold py-2 tabular-nums">
                            {idrFormatter.format(item.endingSaldo)}
                          </TableCell>
                        </TableRow>

                        {isExpanded &&
                          yearMonths.map((m) => (
                            <TableRow
                              key={`m-${m.atMonth}`}
                              className="bg-muted/25 hover:bg-muted/35 text-xs"
                            >
                              <TableCell className="text-center px-4 py-1.5 text-muted-foreground font-medium tabular-nums">
                                Bln {m.atMonth}
                              </TableCell>
                              <TableCell className="text-right px-4 py-1.5 font-mono font-semibold text-primary tabular-nums">
                                {idrFormatter.format(m.jumlahAngsuran)}
                              </TableCell>
                              <TableCell className="text-right px-4 py-1.5 font-mono text-muted-foreground tabular-nums">
                                {idrFormatter.format(m.angsuranPokok)}
                              </TableCell>
                              <TableCell className="text-right px-4 py-1.5 font-mono text-amber-600 dark:text-amber-400 tabular-nums">
                                {idrFormatter.format(m.angsuranBunga)}
                              </TableCell>
                              <TableCell className="text-right px-4 py-1.5 font-mono tabular-nums">
                                {idrFormatter.format(m.saldoPokok)}
                              </TableCell>
                            </TableRow>
                          ))}
                      </Fragment>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          ))}

        {activeTab === "extra" && (
          <ExtraPaymentSection embedded form={form} totalMonths={tableAngsuran.length} />
        )}
      </Card>

      <ScenarioComparison
        scenarios={scenarios}
        selectedScenarioIds={selectedScenarioIds}
        onLoad={handleLoadScenario}
        onToggleCompare={toggleComparison}
        onDelete={handleDeleteScenario}
      />

      {/* Sticky Mobile Summary Bar */}
      <div className="fixed bottom-0 inset-x-0 z-40 lg:hidden border-t bg-card/95 backdrop-blur-md px-4 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-muted-foreground truncate">
            {hasFloatingPhase ? "Cicilan Fixed / bln" : "Cicilan / bln"}
          </p>
          <div className="flex items-baseline gap-2 flex-wrap">
            <span className="text-base font-bold text-primary tabular-nums">
              {idrFormatter.format(firstInstallment)}
            </span>
            {hasFloatingPhase && (
              <span className="text-[11px] font-medium text-amber-600 dark:text-amber-400 tabular-nums">
                → {idrFormatter.format(floatingInstallment)}
              </span>
            )}
          </div>
        </div>
        <Button
          type="button"
          size="sm"
          className="h-9 px-3 text-xs font-semibold shrink-0"
          onClick={() =>
            document.getElementById("ringkasan-cicilan")?.scrollIntoView({ behavior: "smooth" })
          }
        >
          Ringkasan
        </Button>
      </div>
    </div>
  );
}

export default Index;
