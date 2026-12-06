import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { NumericFormat, type NumberFormatValues } from "react-number-format";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { AlertCircle, TrendingDown, Landmark, ArrowRight } from "lucide-react";
import { calculateAffordability } from "@/lib/kpr";
import { idrFormatter } from "@/lib/utils";

export default function Jangkauan() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    income: 15000000,
    debts: 0,
    dp: 100000000,
    rate: 5.5,
    tenor: 15,
  });

  const handleChange = (values: NumberFormatValues, name: keyof typeof form) => {
    setForm((prev) => ({ ...prev, [name]: values.floatValue ?? 0 }));
  };

  const results = useMemo(() => calculateAffordability(form), [form]);

  return (
    <div className="container py-8 sm:py-10">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="space-y-1.5 max-w-2xl">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Cek Jangkauan KPR Anda</h1>
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
            Hitung harga properti maksimal yang bisa Anda ajukan berdasarkan penghasilan bulanan dan
            komitmen cicilan saat ini.
          </p>
        </div>

        {/* Unified Flat Split Panel */}
        <div className="border bg-card rounded-md overflow-hidden grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-border">
          {/* Left Column: Form */}
          <div className="lg:col-span-7 p-6 sm:p-8 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="income" className="text-sm font-semibold text-foreground">
                  Penghasilan Bersih Bulanan (Take Home Pay)
                </Label>
                <NumericFormat
                  id="income"
                  customInput={Input}
                  className="h-12 text-lg font-bold border border-input bg-background tabular-nums"
                  value={form.income}
                  prefix="Rp. "
                  allowNegative={false}
                  thousandSeparator="."
                  decimalSeparator=","
                  onValueChange={(v) => handleChange(v, "income")}
                />
                <input
                  type="range"
                  min={3_000_000}
                  max={100_000_000}
                  step={1_000_000}
                  value={Math.min(100_000_000, Math.max(3_000_000, form.income))}
                  onChange={(e) => setForm((prev) => ({ ...prev, income: Number(e.target.value) }))}
                  aria-label="Geser penghasilan bulanan"
                  className="w-full accent-primary cursor-pointer"
                />
                <p className="text-xs text-muted-foreground">
                  Gabungan penghasilan suami &amp; istri jika joint income.
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="debts" className="text-sm font-semibold text-foreground">
                  Cicilan Lain Saat Ini
                </Label>
                <NumericFormat
                  id="debts"
                  customInput={Input}
                  className="h-11 text-sm border border-input bg-background tabular-nums"
                  value={form.debts}
                  prefix="Rp. "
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
                  className="h-11 text-sm border border-input bg-background tabular-nums"
                  value={form.dp}
                  prefix="Rp. "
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
                  className="h-11 text-sm border border-input bg-background tabular-nums"
                  value={form.rate}
                  suffix=" %"
                  allowNegative={false}
                  decimalScale={2}
                  onValueChange={(v) => handleChange(v, "rate")}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="tenor" className="text-sm font-semibold text-foreground">
                  Tenor KPR (Tahun)
                </Label>
                <NumericFormat
                  id="tenor"
                  customInput={Input}
                  className="h-11 text-sm border border-input bg-background tabular-nums"
                  value={form.tenor}
                  suffix=" Tahun"
                  allowNegative={false}
                  onValueChange={(v) => handleChange(v, "tenor")}
                />
                <input
                  type="range"
                  min={1}
                  max={30}
                  step={1}
                  value={Math.min(30, Math.max(1, form.tenor))}
                  onChange={(e) => setForm((prev) => ({ ...prev, tenor: Number(e.target.value) }))}
                  aria-label="Geser tenor KPR"
                  className="w-full accent-primary cursor-pointer"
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
                Bank di Indonesia umumnya memberikan toleransi cicilan maksimal{" "}
                <strong>30–35%</strong> dari total penghasilan. Cicilan lain akan mengurangi porsi
                KPR Anda.
              </p>
            </div>
          </div>

          {/* Right Column: Results */}
          <div className="lg:col-span-5 p-6 sm:p-8 bg-muted/20 flex flex-col justify-between space-y-6">
            <div className="space-y-6">
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-muted-foreground">Harga Properti Maksimal</p>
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

              <div className="grid grid-cols-2 gap-4 pt-5 border-t">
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
                </div>
              </div>
            </div>

            <div className="pt-4 border-t">
              <Button
                className="w-full h-11 font-semibold gap-2"
                disabled={results.maxLoan <= 0}
                onClick={() => {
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
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-foreground">Tips Meningkatkan Jangkauan</h3>
          <div className="border rounded-md bg-card grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-border">
            {[
              {
                title: "Kurangi Cicilan Lain",
                desc: "Melunasi utang kecil (HP/Motor) akan meningkatkan 'Cicilan Ideal' Anda di mata bank.",
              },
              {
                title: "Perbesar Uang Muka",
                desc: "Setiap kenaikan DP 10jt akan langsung menaikkan harga properti yang bisa dijangkau.",
              },
              {
                title: "Ubah Tenor Lebih Lama",
                desc: "Menambah masa kredit (misal 15 ke 20th) memperkecil cicilan tapi total bunga bertambah.",
              },
            ].map((tip) => (
              <div key={tip.title} className="p-5 space-y-1.5">
                <h4 className="text-xs font-bold text-foreground">{tip.title}</h4>
                <p className="text-xs text-muted-foreground leading-relaxed">{tip.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
