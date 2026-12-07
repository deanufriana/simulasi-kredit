import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { NumericFormat, type NumberFormatValues } from "react-number-format";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { RangeSlider } from "@/components/ui/range-slider";
import { AlertCircle, TrendingDown, Landmark, ArrowRight } from "lucide-react";
import { calculateAffordability } from "@/lib/kpr";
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

export default function Jangkauan() {
  const navigate = useNavigate();
  const [incomeCurrency, setIncomeCurrency] = useState<CurrencyCode>("IDR");
  const { rates, date: fxDate, isFallback: fxFallback } = useFxRates();
  const [form, setForm] = useState({
    income: 15000000,
    debts: 0,
    dp: 100000000,
    rate: 5.5,
    tenor: 15,
  });

  const activeCurrencyMeta = CURRENCIES[incomeCurrency];

  const handleCurrencyChange = (nextCurrency: CurrencyCode) => {
    if (nextCurrency === incomeCurrency) return;
    trackEvent("Affordability", "Select Currency", nextCurrency);
    const currentIdr = convertToIdr(form.income, incomeCurrency, rates);
    const converted = convertFromIdr(currentIdr, nextCurrency, rates);
    const rounded =
      nextCurrency === "IDR"
        ? Math.round(converted / 500_000) * 500_000
        : Math.round(converted / 50) * 50;
    setIncomeCurrency(nextCurrency);
    setForm((prev) => ({
      ...prev,
      income: Math.max(0, rounded),
    }));
  };

  const handleChange = (values: NumberFormatValues, name: keyof typeof form) => {
    setForm((prev) => ({ ...prev, [name]: values.floatValue ?? 0 }));
  };

  const incomeIdr = useMemo(
    () => convertToIdr(form.income, incomeCurrency, rates),
    [form.income, incomeCurrency, rates],
  );

  const results = useMemo(
    () => calculateAffordability({ ...form, income: incomeIdr }),
    [form, incomeIdr],
  );

  return (
    <div className="container py-5 sm:py-6 space-y-6">
      <title>Cek Jangkauan - Simulasi Kredit</title>
      <div className="space-y-1 max-w-2xl">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
          Cek Jangkauan Kredit Anda
        </h1>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Hitung plafon pinjaman dan nilai pembelian maksimal (properti, kendaraan, atau aset
          lainnya) berdasarkan penghasilan bulanan serta cicilan saat ini.
        </p>
      </div>

      {/* Unified Flat Split Panel */}
      <div className="border bg-card rounded-lg overflow-hidden grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-border">
        {/* Left Column: Form */}
        <div className="lg:col-span-7 p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5 md:col-span-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <Label htmlFor="income" className="text-sm font-semibold text-foreground">
                  Penghasilan Bersih Bulanan (Take Home Pay)
                </Label>
                <div
                  className="inline-flex rounded-md border bg-muted/40 p-0.5 text-[11px] font-semibold"
                  role="group"
                  aria-label="Mata uang penghasilan"
                >
                  {CURRENCY_LIST.map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => handleCurrencyChange(code)}
                      className={`px-2 py-0.5 rounded-sm transition-colors ${
                        incomeCurrency === code
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {code}
                    </button>
                  ))}
                </div>
              </div>
              <NumericFormat
                id="income"
                customInput={Input}
                className="h-10 text-base font-bold border border-input bg-background tabular-nums"
                value={form.income}
                prefix={activeCurrencyMeta.prefix}
                allowNegative={false}
                thousandSeparator="."
                decimalSeparator=","
                onValueChange={(v) => handleChange(v, "income")}
              />
              <RangeSlider
                min={activeCurrencyMeta.sliderMin}
                max={activeCurrencyMeta.sliderMax}
                step={activeCurrencyMeta.sliderStep}
                value={form.income}
                onChange={(val) => setForm((prev) => ({ ...prev, income: val }))}
                ariaLabel="Geser penghasilan bulanan"
                minLabel={activeCurrencyMeta.minLabel}
                maxLabel={activeCurrencyMeta.maxLabel}
              />
              {incomeCurrency !== "IDR" ? (
                <p className="text-xs text-primary font-medium tabular-nums">
                  ≈ {idrFormatter.format(incomeIdr)} / bln ·{" "}
                  {fxFallback ? "Kurs estimasi" : `Kurs ECB ${fxDate ?? ""}`} (1 {incomeCurrency} ={" "}
                  {idrFormatter.format(rates[incomeCurrency])})
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Gabungan penghasilan suami &amp; istri jika joint income.
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="debts" className="text-sm font-semibold text-foreground">
                Cicilan Lain Saat Ini
              </Label>
              <NumericFormat
                id="debts"
                customInput={Input}
                className="h-10 text-sm border border-input bg-background tabular-nums"
                value={form.debts}
                prefix="Rp "
                allowNegative={false}
                thousandSeparator="."
                decimalSeparator=","
                onValueChange={(v) => handleChange(v, "debts")}
                placeholder="Contoh: Cicilan Mobil, HP, dll"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="dp" className="text-sm font-semibold text-foreground">
                Uang Muka (Down Payment)
              </Label>
              <NumericFormat
                id="dp"
                customInput={Input}
                className="h-10 text-sm border border-input bg-background tabular-nums"
                value={form.dp}
                prefix="Rp "
                allowNegative={false}
                thousandSeparator="."
                decimalSeparator=","
                onValueChange={(v) => handleChange(v, "dp")}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="rate" className="text-sm font-semibold text-foreground">
                Estimasi Suku Bunga
              </Label>
              <NumericFormat
                id="rate"
                customInput={Input}
                className="h-10 text-sm border border-input bg-background tabular-nums"
                value={form.rate}
                suffix=" %"
                allowNegative={false}
                decimalScale={2}
                onValueChange={(v) => handleChange(v, "rate")}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="tenor" className="text-sm font-semibold text-foreground">
                Tenor Pinjaman (Tahun)
              </Label>
              <NumericFormat
                id="tenor"
                customInput={Input}
                className="h-10 text-sm border border-input bg-background tabular-nums"
                value={form.tenor}
                suffix=" Tahun"
                allowNegative={false}
                onValueChange={(v) => handleChange(v, "tenor")}
              />
              <RangeSlider
                min={1}
                max={30}
                step={1}
                value={form.tenor}
                onChange={(val) => setForm((prev) => ({ ...prev, tenor: val }))}
                ariaLabel="Geser tenor KPR"
                minLabel="1 Thn"
                maxLabel="30 Thn"
              />
            </div>
          </div>

          <div className="p-4 rounded-md bg-amber-50 dark:bg-amber-500/10 border border-amber-200/70 dark:border-amber-500/20 flex gap-3 items-start">
            <AlertCircle
              className="h-4 w-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <p className="text-xs leading-relaxed text-amber-800 dark:text-amber-200/90">
              <strong className="font-semibold text-amber-900 dark:text-amber-100">
                Catatan Perbankan:
              </strong>{" "}
              Bank dan lembaga pembiayaan di Indonesia umumnya memberikan toleransi total cicilan{" "}
              <strong>30–35%</strong> dari penghasilan. Cicilan lain akan mengurangi plafon yang
              dapat disetujui.
            </p>
          </div>
        </div>

        {/* Right Column: Results */}
        <div className="lg:col-span-5 p-4 sm:p-5 bg-muted/20 flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-muted-foreground">
                Nilai Aset / Pembelian Maksimal
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight tabular-nums text-foreground">
                {idrFormatter.format(results.maxPropertyPrice)}
              </h2>
            </div>

            <div className="space-y-2.5 pt-5 border-t">
              <div className="flex justify-between items-end">
                <p className="text-xs font-medium text-muted-foreground">
                  Kesehatan Finansial (DTI)
                </p>
                <p className="text-xs font-bold text-primary tabular-nums">
                  {results.dti.toFixed(1)}%
                </p>
              </div>
              <div className="h-2 w-full bg-muted rounded-sm overflow-hidden">
                <div
                  className={`h-full transition-all duration-700 ease-out ${
                    results.dti > 35
                      ? "bg-rose-500"
                      : results.dti > 30
                        ? "bg-amber-500"
                        : "bg-primary"
                  }`}
                  style={{ width: `${Math.min(100, (results.dti / 40) * 100)}%` }}
                />
              </div>
              <p className="text-[11px] text-muted-foreground text-right">Batas Aman Bank: 30%</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 pt-5 border-t">
              <div className="p-3.5 rounded-md bg-background border space-y-1">
                <p className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                  <Landmark className="h-3.5 w-3.5" aria-hidden="true" />
                  Plafon Pinjaman
                </p>
                <p className="text-base sm:text-lg font-semibold tabular-nums text-foreground">
                  {idrFormatter.format(results.maxLoan)}
                </p>
              </div>
              <div className="p-3.5 rounded-md bg-background border space-y-1">
                <p className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                  <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
                  Cicilan Ideal
                </p>
                <p className="text-base sm:text-lg font-semibold tabular-nums text-foreground">
                  {idrFormatter.format(results.maxInstallment)}
                </p>
                {incomeCurrency !== "IDR" && (
                  <p className="text-[11px] text-muted-foreground tabular-nums">
                    ≈{" "}
                    {formatCurrency(
                      convertFromIdr(results.maxInstallment, incomeCurrency, rates),
                      incomeCurrency,
                    )}{" "}
                    / bln
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="pt-4 border-t">
            <Button
              className="w-full h-11 font-semibold gap-2"
              disabled={results.maxLoan <= 0}
              onClick={() => {
                trackEvent("Affordability", "Simulate Max Loan", incomeCurrency);
                const params = new URLSearchParams({
                  jumlah: String(Math.round(results.maxLoan)),
                  fixRate: String(form.rate),
                  tenor: String(form.tenor),
                  per: "year",
                });
                void navigate(`/?${params.toString()}`);
              }}
            >
              Simulasikan Plafon Ini
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </div>

      {/* Hairline-divided 3-column tips strip */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold tracking-tight text-foreground">
          Tips Meningkatkan Jangkauan
        </h2>
        <div className="border rounded-lg bg-card grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-border">
          {[
            {
              title: "Kurangi Cicilan Lain",
              desc: "Melunasi utang kecil (HP/Paylater) akan meningkatkan 'Cicilan Ideal' Anda di mata bank.",
            },
            {
              title: "Perbesar Uang Muka",
              desc: "Setiap kenaikan DP 10jt akan langsung menaikkan nilai aset yang bisa Anda jangkau.",
            },
            {
              title: "Sesuaikan Tenor",
              desc: "Menambah masa kredit memperkecil cicilan bulanan, tetapi total bunga ikut bertambah.",
            },
          ].map((tip) => (
            <div key={tip.title} className="p-4 sm:p-5 space-y-1.5">
              <h3 className="text-xs font-bold text-foreground">{tip.title}</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">{tip.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
