import { useMemo, useState } from "react";
import { Link } from "react-router";
import { NumericFormat } from "react-number-format";
import { Check, FileSpreadsheet, RotateCcw, Save, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { trackEvent } from "@/lib/analytics";
import {
  CURRENCIES,
  CURRENCY_LIST,
  convertFromIdr,
  convertToIdr,
  formatCurrency,
  useFxRates,
  type CurrencyCode,
} from "@/lib/fx";
import type { KprForm } from "@/lib/kpr";
import { idrFormatter } from "@/lib/utils";

function getDtiStatus(pct: number) {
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
}

interface InstallmentSummaryProps {
  form: KprForm;
  firstInstallment: number;
  lastInstallment: number;
  floatingInstallment: number;
  hasFloatingPhase: boolean;
  installmentDelta: number;
  installmentDeltaPct: number;
  totalBayar: number;
  totalBungaYangDibayar: number;
  copiedLink: boolean;
  onSaveScenario: (name: string) => void;
  onCopyShareLink: () => void;
  onReset: () => void;
  onExportExcel: () => void;
}

export function InstallmentSummary({
  form,
  firstInstallment,
  lastInstallment,
  floatingInstallment,
  hasFloatingPhase,
  installmentDelta,
  installmentDeltaPct,
  totalBayar,
  totalBungaYangDibayar,
  copiedLink,
  onSaveScenario,
  onCopyShareLink,
  onReset,
  onExportExcel,
}: InstallmentSummaryProps) {
  const { method } = form;
  const isMonthUnit = form.per === "month";

  const [showDtiWidget, setShowDtiWidget] = useState(false);
  const [monthlyIncome, setMonthlyIncome] = useState(15_000_000);
  const [incomeCurrency, setIncomeCurrency] = useState<CurrencyCode>("IDR");
  const { rates: fxRates, date: fxDate, isFallback: fxFallback } = useFxRates();

  const [isSaving, setIsSaving] = useState(false);
  const [scenarioName, setScenarioName] = useState("");

  const monthlyIncomeIdr = useMemo(
    () => convertToIdr(monthlyIncome, incomeCurrency, fxRates),
    [monthlyIncome, incomeCurrency, fxRates],
  );
  const dtiFixedPct = monthlyIncomeIdr > 0 ? (firstInstallment / monthlyIncomeIdr) * 100 : 0;
  const dtiFloatingPct = monthlyIncomeIdr > 0 ? (floatingInstallment / monthlyIncomeIdr) * 100 : 0;
  const dtiStatus = getDtiStatus(hasFloatingPhase ? dtiFloatingPct : dtiFixedPct);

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

  const handleConfirmSave = () => {
    if (!scenarioName.trim()) return;
    onSaveScenario(scenarioName);
    setScenarioName("");
    setIsSaving(false);
  };

  return (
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
                        installmentDelta > 0 ? "text-amber-600 dark:text-amber-400" : "text-primary"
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
            <p className="text-xs font-medium text-muted-foreground mb-1">Estimasi Total Bayar</p>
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
              <span className="h-2 w-2 rounded-xs bg-primary inline-block" aria-hidden="true" />
              Pokok {totalBayar > 0 ? Math.round((form.pinjaman.jumlah / totalBayar) * 100) : 0}%
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-xs bg-amber-500 inline-block" aria-hidden="true" />
              Bunga {totalBayar > 0 ? Math.round((totalBungaYangDibayar / totalBayar) * 100) : 0}%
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
              onKeyDown={(e) => e.key === "Enter" && handleConfirmSave()}
            />
            <Button
              size="sm"
              className="h-9 px-2.5"
              onClick={handleConfirmSave}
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
                onClick={onCopyShareLink}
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
                onClick={onReset}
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
              onClick={onExportExcel}
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              Export Excel
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
