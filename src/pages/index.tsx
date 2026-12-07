import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import * as Tabs from "@radix-ui/react-tabs";
import { AmortizationChart } from "@/components/AmortizationChart";
import { AmortizationScheduleTable } from "@/components/calculator/AmortizationScheduleTable";
import { InstallmentSummary } from "@/components/calculator/InstallmentSummary";
import { LoanParameterForm } from "@/components/calculator/LoanParameterForm";
import { LoanTypeTabs } from "@/components/calculator/LoanTypeTabs";
import { MobileSummaryBar } from "@/components/calculator/MobileSummaryBar";
import { ExtraPaymentSection } from "@/components/ExtraPaymentSection";
import { ScenarioComparison } from "@/components/ScenarioComparison";
import { Card } from "@/components/ui/card";
import { yearToMonth } from "@/constant/formula";
import { useKprForm } from "@/hooks/useKprForm";
import { useScenarios } from "@/hooks/useScenarios";
import { trackEvent } from "@/lib/analytics";
import { exportKprExcel } from "@/lib/exportExcel";
import {
  DEFAULT_FORM,
  LOAN_TYPE_PRESETS,
  calculateAmortization,
  calculateYearlyBreakdown,
  estimateEffectiveRateFromFlat,
  type InterestMethod,
  type LoanType,
  type Scenario,
} from "@/lib/kpr";
import { idrFormatter } from "@/lib/utils";

type AnalyticsTab = "chart" | "schedule" | "extra";

const ANALYTICS_TABS: { id: AnalyticsTab; short: string; extra: string }[] = [
  { id: "chart", short: "Grafik", extra: "" },
  { id: "schedule", short: "Jadwal", extra: " Angsuran" },
  { id: "extra", short: "Pelunasan", extra: " Dipercepat" },
];

function Index() {
  const [searchParams] = useSearchParams();
  const { form, dispatch, resetFormStorage } = useKprForm(searchParams);
  const { scenarios, selectedScenarioIds, saveScenario, deleteScenario, toggleComparison } =
    useScenarios();

  const { loanType, method } = form;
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
  const [activeTab, setActiveTab] = useState<AnalyticsTab>("chart");
  const [expandedYears, setExpandedYears] = useState<Set<number>>(() => new Set());
  const [copiedLink, setCopiedLink] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");

  useEffect(() => {
    if (!statusMessage) return;
    const timer = window.setTimeout(() => setStatusMessage(""), 3000);
    return () => window.clearTimeout(timer);
  }, [statusMessage]);

  const handleSelectLoanType = (nextType: LoanType) => {
    const preset = LOAN_TYPE_PRESETS[nextType];
    dispatch({ type: "SELECT_LOAN_TYPE", loanType: nextType });
    setShowPropertyMode(false);
    setStatusMessage(`Preset ${preset.label} diterapkan.`);
    trackEvent("Calculator", "Select Loan Type", nextType);
  };

  const handleMethodChange = (nextMethod: InterestMethod) => {
    trackEvent("Calculator", "Select Method", nextMethod);
    dispatch({ type: "SET_METHOD", method: nextMethod });
  };

  const handleTogglePropertyMode = () => {
    const next = !showPropertyMode;
    setShowPropertyMode(next);
    if (next) {
      const estPrice = Math.round(form.pinjaman.jumlah / (1 - dpPercent / 100 || 0.8));
      setPropertyPrice(estPrice);
      setDpNominal(Math.max(0, estPrice - form.pinjaman.jumlah));
    }
  };

  const syncLoanFromProperty = (nextPrice: number, nextDpNominal: number) => {
    const loan = Math.max(0, Math.round(nextPrice - nextDpNominal));
    dispatch({ type: "SET_PINJAMAN", field: "jumlah", value: loan });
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

  const handleReset = () => {
    resetFormStorage();
    setPropertyPrice(Math.round(DEFAULT_FORM.pinjaman.jumlah / 0.8));
    setDpPercent(20);
    setDpNominal(Math.round((DEFAULT_FORM.pinjaman.jumlah / 0.8) * 0.2));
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

  const handleSaveScenario = (name: string) => {
    saveScenario(name, form, {
      installment: firstInstallment,
      totalInterest: totalBungaYangDibayar,
      totalPayment: totalBayar,
    });
    setStatusMessage(`Skenario "${name}" disimpan.`);
    trackEvent("Scenario", "Save", loanType);
  };

  const handleLoadScenario = (scenario: Scenario) => {
    dispatch({ type: "LOAD_FORM", form: scenario.form });
    setShowPropertyMode(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
    setStatusMessage(`Skenario "${scenario.name}" dimuat.`);
  };

  const handleExportExcel = async () => {
    trackEvent("Calculator", "Export Excel", loanType);
    await exportKprExcel(form, tableAngsuran, fixMonthsCount);
  };

  const upfrontFeeRate = loanType === "kpr" ? 0.06 : 0.03;
  const estimatedUpfrontFees = Math.round(propertyPrice * upfrontFeeRate);
  const totalUpfrontCash = dpNominal + estimatedUpfrontFees;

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
      <title>Simulasi Kredit - Kalkulator KPR, Kendaraan &amp; Pinjaman</title>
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
        <LoanTypeTabs loanType={loanType} onSelectLoanType={handleSelectLoanType}>
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-border">
            <LoanParameterForm
              form={form}
              dispatch={dispatch}
              equivalentEffectiveRate={equivalentEffectiveRate}
              showPropertyMode={showPropertyMode}
              onTogglePropertyMode={handleTogglePropertyMode}
              propertyPrice={propertyPrice}
              dpType={dpType}
              dpPercent={dpPercent}
              dpNominal={dpNominal}
              upfrontFeeRate={upfrontFeeRate}
              estimatedUpfrontFees={estimatedUpfrontFees}
              totalUpfrontCash={totalUpfrontCash}
              onPropertyPriceChange={handlePropertyPriceChange}
              onDpTypeChange={setDpType}
              onDpChange={handleDpChange}
              onMethodChange={handleMethodChange}
            />

            <InstallmentSummary
              form={form}
              firstInstallment={firstInstallment}
              lastInstallment={lastInstallment}
              floatingInstallment={floatingInstallment}
              hasFloatingPhase={hasFloatingPhase}
              installmentDelta={installmentDelta}
              installmentDeltaPct={installmentDeltaPct}
              totalBayar={totalBayar}
              totalBungaYangDibayar={totalBungaYangDibayar}
              copiedLink={copiedLink}
              onSaveScenario={handleSaveScenario}
              onCopyShareLink={handleCopyShareLink}
              onReset={handleReset}
              onExportExcel={handleExportExcel}
            />
          </div>
        </LoanTypeTabs>
      </div>

      {/* Unified Tabbed Analytics Card */}
      <Card className="border bg-card overflow-hidden">
        <Tabs.Root
          value={activeTab}
          onValueChange={(val) => {
            const tab = val as AnalyticsTab;
            setActiveTab(tab);
            trackEvent("Calculator", "Switch Tab", tab);
          }}
          className="w-full"
        >
          <div className="flex items-center justify-between gap-2 px-3 sm:px-4 pt-2.5 border-b bg-muted/20 overflow-x-auto">
            <Tabs.List aria-label="Analisis simulasi kredit" className="flex items-center gap-1">
              {ANALYTICS_TABS.map((tab) => (
                <Tabs.Trigger
                  key={tab.id}
                  value={tab.id}
                  className="px-3 py-2 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap -mb-px border-transparent text-muted-foreground hover:text-foreground data-[state=active]:border-primary data-[state=active]:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-t"
                >
                  {tab.short}
                  {tab.extra && <span className="hidden sm:inline">{tab.extra}</span>}
                </Tabs.Trigger>
              ))}
            </Tabs.List>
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

          <Tabs.Content value="chart">
            <AmortizationChart
              embedded
              data={yearlyBreakdown}
              formatter={idrFormatter}
              onSelectYear={handleSelectYearFromChart}
            />
          </Tabs.Content>

          <Tabs.Content value="schedule">
            <AmortizationScheduleTable
              tableAngsuran={tableAngsuran}
              yearlyBreakdown={yearlyBreakdown}
              loanAmount={form.pinjaman.jumlah}
              method={method}
              expandedYears={expandedYears}
              onToggleYear={toggleYearExpanded}
              onReset={handleReset}
            />
          </Tabs.Content>

          <Tabs.Content value="extra">
            <ExtraPaymentSection embedded form={form} totalMonths={tableAngsuran.length} />
          </Tabs.Content>
        </Tabs.Root>
      </Card>

      <ScenarioComparison
        scenarios={scenarios}
        selectedScenarioIds={selectedScenarioIds}
        onLoad={handleLoadScenario}
        onToggleCompare={(id) =>
          toggleComparison(id, () => trackEvent("Scenario", "Compare", loanType))
        }
        onDelete={deleteScenario}
      />

      <MobileSummaryBar
        hasFloatingPhase={hasFloatingPhase}
        firstInstallment={firstInstallment}
        floatingInstallment={floatingInstallment}
      />
    </div>
  );
}

export default Index;
