import { Fragment, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { NumericFormat } from "react-number-format";
import { yearToMonth } from "@/constant/formula";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  FileSpreadsheet,
  Check,
  Save,
  Share2,
  RotateCcw,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { AmortizationChart } from "@/components/AmortizationChart";
import { ScenarioComparison } from "@/components/ScenarioComparison";
import { exportKprExcel } from "@/lib/exportExcel";
import {
  DEFAULT_FORM,
  RATE_PRESETS,
  TENOR_PRESETS_YEARS,
  calculateAmortization,
  calculateYearlyBreakdown,
  normalizeToYears,
  parseFormFromSearchParams,
  type KprForm,
  type Scenario,
} from "@/lib/kpr";
import { idrFormatter } from "@/lib/utils";

function Index() {
  const [searchParams] = useSearchParams();

  const [form, setForm] = useState<KprForm>(() => {
    const fromQuery = parseFormFromSearchParams(searchParams);
    if (fromQuery) return fromQuery;

    try {
      const saved = localStorage.getItem("kpr_simulator_form");
      if (saved) {
        return normalizeToYears(JSON.parse(saved));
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

  // Optional Property + DP calculator mode
  const [showPropertyMode, setShowPropertyMode] = useState(false);
  const [propertyPrice, setPropertyPrice] = useState<number>(() =>
    Math.round(form.pinjaman.jumlah / 0.8),
  );
  const [dpType, setDpType] = useState<"percent" | "nominal">("percent");
  const [dpPercent, setDpPercent] = useState<number>(20);
  const [dpNominal, setDpNominal] = useState<number>(() =>
    Math.round((form.pinjaman.jumlah / 0.8) * 0.2),
  );

  // Table view defaults to Yearly for cleaner scanning
  const [tableView, setTableView] = useState<"yearly" | "monthly">("yearly");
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

      const totalYears = Math.max(0, next.pinjaman.periode);
      const fixYears = Math.min(totalYears, Math.max(0, next.bungaFix.periode));
      next.bungaFix.periode = fixYears;
      next.bungaFloating.periode = Math.max(0, totalYears - fixYears);

      return next;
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

  const applyTenorPreset = (years: number) => {
    setForm((prev) => {
      const fixYears = Math.min(years, prev.bungaFix.periode);
      return {
        ...prev,
        pinjaman: { ...prev.pinjaman, periode: years },
        bungaFix: { ...prev.bungaFix, periode: fixYears },
        bungaFloating: { ...prev.bungaFloating, periode: Math.max(0, years - fixYears) },
      };
    });
  };

  const applyRatePreset = (fixRate: number, fixYears: number, floatRate: number) => {
    setForm((prev) => {
      const clampedFix = Math.min(prev.pinjaman.periode, fixYears);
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
      jumlah: String(form.pinjaman.jumlah),
      per: "year",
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
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      setStatusMessage("Gagal menyalin tautan.");
    }
  };

  const tableAngsuran = useMemo(() => calculateAmortization(form), [form]);

  const fixMonthsCount = useMemo(
    () => Math.round(yearToMonth({ ...form.bungaFix, per: form.per })),
    [form.bungaFix, form.per],
  );

  const yearlyBreakdown = useMemo(
    () => calculateYearlyBreakdown(tableAngsuran, fixMonthsCount),
    [tableAngsuran, fixMonthsCount],
  );

  const totalBungaYangDibayar = useMemo(
    () => tableAngsuran.reduce((prev, curr) => prev + curr.angsuranBunga, 0),
    [tableAngsuran],
  );

  const totalBungaYangFix = useMemo(
    () =>
      tableAngsuran
        .filter((item) => item.atMonth <= fixMonthsCount)
        .reduce((prev, curr) => prev + curr.angsuranBunga, 0),
    [tableAngsuran, fixMonthsCount],
  );

  const totalBungaYangFloat = useMemo(
    () =>
      tableAngsuran
        .filter((item) => item.atMonth > fixMonthsCount)
        .reduce((prev, curr) => prev + curr.angsuranBunga, 0),
    [tableAngsuran, fixMonthsCount],
  );

  const totalBayar = form.pinjaman.jumlah + totalBungaYangDibayar;

  const fixedInstallment = tableAngsuran[0]?.jumlahAngsuran || 0;
  const hasFloatingPhase = fixMonthsCount < tableAngsuran.length;
  const floatingInstallment = hasFloatingPhase
    ? tableAngsuran[fixMonthsCount]?.jumlahAngsuran || 0
    : fixedInstallment;
  const installmentDelta = floatingInstallment - fixedInstallment;
  const installmentDeltaPct =
    fixedInstallment > 0 ? (installmentDelta / fixedInstallment) * 100 : 0;

  const handleSaveScenario = () => {
    if (!scenarioName.trim()) return;

    const newScenario: Scenario = {
      id: crypto.randomUUID(),
      name: scenarioName,
      form: structuredClone(form),
      results: {
        installment: fixedInstallment,
        totalInterest: totalBungaYangDibayar,
        totalPayment: totalBayar,
      },
    };

    setScenarios([...scenarios, newScenario]);
    setStatusMessage(`Skenario "${scenarioName}" disimpan.`);
    setScenarioName("");
    setIsSaving(false);
  };

  const handleLoadScenario = (scenario: Scenario) => {
    setForm(normalizeToYears(scenario.form));
    setShowPropertyMode(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
    setStatusMessage(`Skenario "${scenario.name}" dimuat.`);
  };

  const handleDeleteScenario = (id: string) => {
    setScenarios(scenarios.filter((s) => s.id !== id));
    setSelectedScenarioIds(selectedScenarioIds.filter((sid) => sid !== id));
  };

  const toggleComparison = (id: string) => {
    setSelectedScenarioIds((prev) =>
      prev.includes(id) ? prev.filter((sid) => sid !== id) : [...prev, id],
    );
  };

  const handleExportExcel = async () => {
    await exportKprExcel(form, tableAngsuran, fixMonthsCount);
  };

  return (
    <div className="container py-8 sm:py-10 space-y-8">
      <div className="space-y-1.5">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
          Simulasi Cicilan KPR
        </h1>
        <p className="text-sm sm:text-base text-muted-foreground">
          Hitung estimasi cicilan masa fixed dan floating secara instan.
        </p>
      </div>

      {statusMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 rounded-md border bg-card px-4 py-2.5 text-xs font-semibold text-foreground animate-in fade-in slide-in-from-bottom-2 duration-200"
        >
          {statusMessage}
        </div>
      )}

      {/* Unified Flat Split Panel: Inputs (left) + Live Summary (right) */}
      <div className="border bg-card rounded-md overflow-hidden grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-border">
        {/* Left Column: Inputs */}
        <div className="lg:col-span-7 p-5 sm:p-6 space-y-6">
          <div className="flex items-center justify-between gap-3 flex-wrap pb-4 border-b">
            <h2 className="text-base font-bold">Parameter Pinjaman</h2>
            <button
              type="button"
              onClick={() => {
                const next = !showPropertyMode;
                setShowPropertyMode(next);
                if (next) {
                  const estPrice = Math.round(form.pinjaman.jumlah / (1 - dpPercent / 100 || 0.8));
                  setPropertyPrice(estPrice);
                  setDpNominal(Math.max(0, estPrice - form.pinjaman.jumlah));
                }
              }}
              aria-expanded={showPropertyMode}
              className="text-xs font-semibold text-primary hover:underline underline-offset-4"
            >
              {showPropertyMode ? "Tutup hitung DP" : "+ Hitung dari harga properti & DP"}
            </button>
          </div>

          <div className="space-y-6">
            {showPropertyMode && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-md bg-muted/35 border">
                <div className="space-y-1.5">
                  <Label htmlFor="propertyPrice" className="text-xs font-semibold">
                    Harga Properti
                  </Label>
                  <NumericFormat
                    id="propertyPrice"
                    customInput={Input}
                    className="h-10 text-sm font-semibold bg-background tabular-nums"
                    value={propertyPrice}
                    prefix="Rp. "
                    allowNegative={false}
                    thousandSeparator="."
                    decimalSeparator=","
                    onValueChange={(values) => handlePropertyPriceChange(values.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="dpInput" className="text-xs font-semibold">
                      Uang Muka (DP)
                    </Label>
                    <div className="inline-flex rounded-md border overflow-hidden text-xs font-bold">
                      <button
                        type="button"
                        onClick={() => setDpType("percent")}
                        className={`min-h-9 px-3 py-1 transition-colors ${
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
                        className={`min-h-9 px-3 py-1 transition-colors ${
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
                    prefix={dpType === "nominal" ? "Rp. " : undefined}
                    suffix={dpType === "percent" ? " %" : undefined}
                    allowNegative={false}
                    thousandSeparator={dpType === "nominal" ? "." : undefined}
                    decimalSeparator=","
                    decimalScale={dpType === "percent" ? 1 : 0}
                    onValueChange={(values) => handleDpChange(values.value)}
                  />
                </div>
              </div>
            )}

            {/* Essential Inputs: 2 clean rows */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-5">
              <div className="space-y-2 sm:col-span-7">
                <Label htmlFor="jumlah" className="text-sm font-semibold">
                  Plafon Pinjaman
                </Label>
                <NumericFormat
                  id="jumlah"
                  customInput={Input}
                  className="h-12 text-lg font-semibold border border-input bg-background shadow-sm px-4 tabular-nums"
                  name="jumlah"
                  value={form.pinjaman.jumlah}
                  prefix="Rp. "
                  allowNegative={false}
                  thousandSeparator="."
                  decimalSeparator=","
                  onValueChange={(values) => updateField("pinjaman", "jumlah", values.value)}
                />
                <input
                  type="range"
                  min={50_000_000}
                  max={5_000_000_000}
                  step={25_000_000}
                  value={Math.min(5_000_000_000, Math.max(50_000_000, form.pinjaman.jumlah))}
                  onChange={(e) => updateField("pinjaman", "jumlah", e.target.value)}
                  aria-label="Geser plafon pinjaman"
                  className="w-full accent-primary cursor-pointer"
                />
              </div>

              <div className="space-y-2 sm:col-span-5">
                <Label htmlFor="periode" className="text-sm font-semibold">
                  Tenor Pinjaman
                </Label>
                <div className="relative">
                  <Calendar
                    className="absolute left-3 top-4 h-4 w-4 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <NumericFormat
                    id="periode"
                    customInput={Input}
                    className="pl-9 h-12 text-sm font-semibold border border-input bg-background shadow-sm tabular-nums"
                    value={form.pinjaman.periode}
                    name="periode"
                    allowNegative={false}
                    suffix=" Tahun"
                    onValueChange={(values) => updateField("pinjaman", "periode", values.value)}
                  />
                </div>
                <input
                  type="range"
                  min={1}
                  max={30}
                  step={1}
                  value={Math.min(30, Math.max(1, form.pinjaman.periode))}
                  onChange={(e) => applyTenorPreset(Number(e.target.value))}
                  aria-label="Geser tenor pinjaman"
                  className="w-full accent-primary cursor-pointer"
                />
                <div className="flex flex-wrap gap-1.5">
                  {TENOR_PRESETS_YEARS.map((yr) => (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => applyTenorPreset(yr)}
                      className={`min-h-10 sm:min-h-8 px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                        form.pinjaman.periode === yr
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {yr} Thn
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 sm:col-span-4">
                <Label htmlFor="fixRate" className="text-sm font-semibold">
                  Bunga Fixed
                </Label>
                <NumericFormat
                  id="fixRate"
                  customInput={Input}
                  className="h-11 text-sm font-medium px-3.5 border border-input bg-background shadow-sm tabular-nums"
                  name="percentage"
                  value={form.bungaFix.percentage}
                  suffix=" %"
                  allowNegative={false}
                  decimalScale={2}
                  onValueChange={(values) => updateField("bungaFix", "percentage", values.value)}
                />
              </div>

              <div className="space-y-2 sm:col-span-4">
                <Label htmlFor="fixPeriode" className="text-sm font-semibold">
                  Masa Fixed
                </Label>
                <NumericFormat
                  id="fixPeriode"
                  customInput={Input}
                  className="h-11 text-sm font-medium px-3.5 border border-input bg-background shadow-sm tabular-nums"
                  value={form.bungaFix.periode}
                  name="periode"
                  allowNegative={false}
                  suffix=" Tahun"
                  onValueChange={(values) => updateField("bungaFix", "periode", values.value)}
                />
                <p className="text-[11px] text-muted-foreground tabular-nums">
                  Sisa {form.bungaFloating.periode} thn bunga floating
                </p>
              </div>

              <div className="space-y-2 sm:col-span-4">
                <Label htmlFor="floatRate" className="text-sm font-semibold">
                  Bunga Floating
                </Label>
                <NumericFormat
                  id="floatRate"
                  customInput={Input}
                  className="h-11 text-sm font-medium px-3.5 border border-input bg-background shadow-sm tabular-nums"
                  name="percentage"
                  value={form.bungaFloating.percentage}
                  suffix=" %"
                  allowNegative={false}
                  decimalScale={2}
                  onValueChange={(values) =>
                    updateField("bungaFloating", "percentage", values.value)
                  }
                />
                <input
                  type="range"
                  min={0}
                  max={20}
                  step={0.25}
                  value={Math.min(20, Math.max(0, form.bungaFloating.percentage))}
                  onChange={(e) => updateField("bungaFloating", "percentage", e.target.value)}
                  aria-label="Geser bunga floating"
                  className="w-full accent-primary cursor-pointer"
                />
              </div>
            </div>

            {/* Compact Rate Presets */}
            <div className="flex items-center gap-2 flex-wrap pt-2 border-t">
              <span className="text-xs font-semibold text-muted-foreground mr-1">Preset:</span>
              {RATE_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => applyRatePreset(preset.fixRate, preset.fixYears, preset.floatRate)}
                  className="min-h-10 sm:min-h-8 px-3 py-1.5 rounded-md text-xs font-medium bg-muted/60 hover:bg-muted text-foreground transition-colors"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Flat Live Result Ledger */}
        <div className="lg:col-span-5 p-5 sm:p-6 bg-muted/20 flex flex-col justify-between space-y-6">
          <div className="space-y-5">
            <h2 className="text-sm font-semibold text-foreground pb-4 border-b">
              Ringkasan Cicilan
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-md bg-background border space-y-1">
                <p className="text-xs font-medium text-muted-foreground">Fixed / bulan</p>
                <p className="text-lg font-bold text-foreground tabular-nums">
                  {idrFormatter.format(fixedInstallment)}
                </p>
              </div>
              <div className="p-3.5 rounded-md bg-background border space-y-1">
                <p className="text-xs font-medium text-muted-foreground">Floating / bulan</p>
                <p
                  className={`text-lg font-bold tabular-nums ${
                    hasFloatingPhase && installmentDelta > 0
                      ? "text-amber-600 dark:text-amber-400"
                      : "text-primary"
                  }`}
                >
                  {idrFormatter.format(floatingInstallment)}
                </p>
              </div>
            </div>

            {hasFloatingPhase && Math.abs(installmentDelta) >= 1 && (
              <div
                className={`flex items-center justify-between px-3.5 py-2 rounded-md text-xs font-semibold tabular-nums ${
                  installmentDelta > 0
                    ? "bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20"
                    : "bg-primary/10 text-primary border border-primary/20"
                }`}
              >
                <span>Kenaikan saat floating</span>
                <span>
                  {installmentDelta > 0 ? "+" : ""}
                  {idrFormatter.format(installmentDelta)} ({installmentDelta > 0 ? "+" : ""}
                  {installmentDeltaPct.toFixed(1)}%)
                </span>
              </div>
            )}

            <div className="space-y-1 pt-4 border-t">
              <p className="text-xs font-medium text-muted-foreground">Estimasi Total Pembayaran</p>
              <p className="text-3xl font-bold tracking-tight tabular-nums text-foreground">
                {idrFormatter.format(totalBayar)}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-4 border-t">
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-1">Rentang Bunga</p>
                <p className="text-sm font-semibold tabular-nums">
                  {form.bungaFix.percentage}% → {form.bungaFloating.percentage}%
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-1">Total Bunga</p>
                <p className="text-sm font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                  {idrFormatter.format(totalBungaYangDibayar)}
                </p>
              </div>
            </div>

            <div className="space-y-3 pt-1">
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-medium text-muted-foreground tabular-nums">
                  <span>Porsi Pokok</span>
                  <span>
                    {totalBayar > 0 ? Math.round((form.pinjaman.jumlah / totalBayar) * 100) : 0}%
                  </span>
                </div>
                <div className="h-2 w-full bg-muted rounded-sm overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all duration-500 ease-out"
                    style={{
                      width: `${totalBayar > 0 ? (form.pinjaman.jumlah / totalBayar) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-medium text-muted-foreground tabular-nums">
                  <span>Porsi Bunga</span>
                  <span>
                    {totalBayar > 0 ? Math.round((totalBungaYangDibayar / totalBayar) * 100) : 0}%
                  </span>
                </div>
                <div className="h-2 w-full bg-muted rounded-sm overflow-hidden">
                  <div
                    className="h-full bg-amber-500 transition-all duration-500 ease-out"
                    style={{
                      width: `${totalBayar > 0 ? (totalBungaYangDibayar / totalBayar) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-2 pt-4 border-t tabular-nums text-xs">
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground font-medium">Sisa Saldo Setelah Fixed</span>
              <span className="font-semibold text-foreground">
                {idrFormatter.format(
                  fixMonthsCount > 0
                    ? (tableAngsuran[fixMonthsCount - 1]?.saldoPokok ?? 0)
                    : form.pinjaman.jumlah,
                )}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground font-medium">Total Bunga (Fixed)</span>
              <span className="font-semibold text-amber-600 dark:text-amber-400">
                {idrFormatter.format(totalBungaYangFix)}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground font-medium">Total Bunga (Floating)</span>
              <span className="font-semibold text-amber-600 dark:text-amber-400">
                {idrFormatter.format(totalBungaYangFloat)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Full-Width Principal vs Interest Chart */}
      <AmortizationChart data={yearlyBreakdown} formatter={idrFormatter} />

      {/* Full-Width Amortization Schedule */}
      <div className="space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-bold tracking-tight">Jadwal Angsuran</h2>
            <div
              className="inline-flex rounded-md bg-muted p-0.5 text-xs font-semibold"
              role="group"
              aria-label="Tampilan jadwal angsuran"
            >
              <button
                type="button"
                onClick={() => setTableView("yearly")}
                className={`min-h-10 sm:min-h-8 px-3 py-1 rounded-sm transition-colors ${
                  tableView === "yearly"
                    ? "bg-card text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Tahunan
              </button>
              <button
                type="button"
                onClick={() => setTableView("monthly")}
                className={`min-h-10 sm:min-h-8 px-3 py-1 rounded-sm transition-colors ${
                  tableView === "monthly"
                    ? "bg-card text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Bulanan
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {isSaving ? (
              <div className="flex items-center gap-1.5 animate-in slide-in-from-right-2 duration-200">
                <Input
                  className="h-8 w-36 text-xs font-semibold"
                  placeholder="Nama skenario..."
                  aria-label="Nama skenario"
                  value={scenarioName}
                  onChange={(e) => setScenarioName(e.target.value)}
                  autoFocus
                  onKeyDown={(e) => e.key === "Enter" && handleSaveScenario()}
                />
                <Button
                  size="sm"
                  className="h-8 px-2"
                  onClick={handleSaveScenario}
                  aria-label="Simpan skenario"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 px-2 text-xs"
                  onClick={() => setIsSaving(false)}
                >
                  Batal
                </Button>
              </div>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                className="h-10 sm:h-8 px-3 text-xs font-semibold text-primary gap-1.5"
                onClick={() => setIsSaving(true)}
              >
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                Simpan
              </Button>
            )}

            <Button
              variant="ghost"
              size="icon"
              className="h-10 w-10 sm:h-8 sm:w-8 text-muted-foreground hover:text-primary"
              onClick={handleCopyShareLink}
              aria-label="Salin tautan simulasi"
              title="Salin tautan simulasi"
            >
              {copiedLink ? (
                <Check className="h-4 w-4 sm:h-3.5 sm:w-3.5 text-emerald-500" aria-hidden="true" />
              ) : (
                <Share2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
              )}
            </Button>

            <Button
              variant="ghost"
              size="icon"
              className="h-10 w-10 sm:h-8 sm:w-8 text-muted-foreground hover:text-destructive"
              onClick={handleReset}
              aria-label="Atur ulang simulasi"
              title="Atur ulang simulasi"
            >
              <RotateCcw className="h-4 w-4 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
            </Button>

            <Button
              variant="outline"
              size="sm"
              className="h-10 sm:h-8 px-3 gap-1.5 text-xs font-semibold ml-1"
              onClick={handleExportExcel}
            >
              <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
              Excel
            </Button>
          </div>
        </div>

        <Card className="border bg-card overflow-hidden">
          {tableAngsuran.length === 0 || form.pinjaman.jumlah <= 0 ? (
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
              aria-label="Tabel Jadwal Angsuran KPR"
              className="max-h-[560px] overflow-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Table>
                <TableHeader className="sticky top-0 bg-card z-10 border-b">
                  <TableRow className="hover:bg-transparent border-none">
                    <TableHead
                      scope="col"
                      className="w-24 text-center text-xs font-semibold text-muted-foreground"
                    >
                      {tableView === "monthly" ? "Bulan" : "Tahun"}
                    </TableHead>
                    <TableHead scope="col" className="text-xs font-semibold text-muted-foreground">
                      {tableView === "monthly" ? "Angsuran" : "Total Angsuran"}
                    </TableHead>
                    <TableHead scope="col" className="text-xs font-semibold text-muted-foreground">
                      Pokok
                    </TableHead>
                    <TableHead scope="col" className="text-xs font-semibold text-muted-foreground">
                      Bunga
                    </TableHead>
                    <TableHead
                      scope="col"
                      className="text-right pr-6 text-xs font-semibold text-muted-foreground"
                    >
                      Sisa Pinjaman
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tableView === "monthly"
                    ? tableAngsuran.map((item) => {
                        const isTransitionStart =
                          fixMonthsCount > 0 &&
                          fixMonthsCount < tableAngsuran.length &&
                          item.atMonth === fixMonthsCount + 1;

                        return (
                          <Fragment key={item.atMonth}>
                            {isTransitionStart && (
                              <TableRow className="bg-amber-50/80 dark:bg-amber-950/30 hover:bg-amber-50/80 border-y border-amber-200 dark:border-amber-900/50">
                                <TableCell
                                  colSpan={5}
                                  className="py-2.5 px-4 text-xs font-semibold text-amber-800 dark:text-amber-300"
                                >
                                  <div className="flex items-center justify-center gap-2">
                                    <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>
                                      Masa Floating Dimulai (Bulan ke-{item.atMonth}):{" "}
                                      {form.bungaFix.percentage}% → {form.bungaFloating.percentage}%
                                    </span>
                                  </div>
                                </TableCell>
                              </TableRow>
                            )}
                            <TableRow className="hover:bg-muted/40 transition-colors">
                              <TableCell className="text-center font-bold text-muted-foreground py-3.5 tabular-nums">
                                {item.atMonth}
                              </TableCell>
                              <TableCell className="font-bold text-primary text-sm py-3.5 tabular-nums">
                                {idrFormatter.format(item.jumlahAngsuran)}
                              </TableCell>
                              <TableCell className="text-muted-foreground font-medium py-3.5 tabular-nums">
                                {idrFormatter.format(item.angsuranPokok)}
                              </TableCell>
                              <TableCell className="text-amber-600 dark:text-amber-500 font-medium py-3.5 tabular-nums">
                                {idrFormatter.format(item.angsuranBunga)}
                              </TableCell>
                              <TableCell className="text-right pr-6 font-mono text-sm font-semibold py-3.5 tabular-nums">
                                {idrFormatter.format(item.saldoPokok)}
                              </TableCell>
                            </TableRow>
                          </Fragment>
                        );
                      })
                    : yearlyBreakdown.map((item) => (
                        <TableRow key={item.year} className="hover:bg-muted/40 transition-colors">
                          <TableCell className="text-center py-3.5">
                            <div className="flex flex-col items-center gap-1">
                              <span className="font-bold tabular-nums">Thn {item.year}</span>
                              <span
                                className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${
                                  item.phase === "fixed"
                                    ? "bg-primary/10 text-primary"
                                    : item.phase === "mixed"
                                      ? "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400"
                                      : "bg-muted text-muted-foreground"
                                }`}
                              >
                                {item.phase === "fixed"
                                  ? "Fixed"
                                  : item.phase === "mixed"
                                    ? "Transisi"
                                    : "Floating"}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="font-bold text-primary text-sm py-3.5 tabular-nums">
                            {idrFormatter.format(item.totalAngsuran)}
                          </TableCell>
                          <TableCell className="text-muted-foreground font-medium py-3.5 tabular-nums">
                            {idrFormatter.format(item.totalPokok)}
                          </TableCell>
                          <TableCell className="text-amber-600 dark:text-amber-500 font-medium py-3.5 tabular-nums">
                            {idrFormatter.format(item.totalBunga)}
                          </TableCell>
                          <TableCell className="text-right pr-6 font-mono text-sm font-semibold py-3.5 tabular-nums">
                            {idrFormatter.format(item.endingSaldo)}
                          </TableCell>
                        </TableRow>
                      ))}
                </TableBody>
              </Table>
            </div>
          )}
        </Card>
      </div>

      <ScenarioComparison
        scenarios={scenarios}
        selectedScenarioIds={selectedScenarioIds}
        onLoad={handleLoadScenario}
        onToggleCompare={toggleComparison}
        onDelete={handleDeleteScenario}
      />
    </div>
  );
}

export default Index;
