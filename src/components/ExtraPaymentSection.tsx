import { useMemo, useState } from "react";
import { NumericFormat } from "react-number-format";
import { ChevronDown, ChevronUp, FastForward, RotateCcw } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { calculateExtraPayment, type KprForm } from "@/lib/kpr";
import { idrFormatter } from "@/lib/utils";

interface ExtraPaymentSectionProps {
  form: KprForm;
  totalMonths: number;
  embedded?: boolean;
}

function formatDuration(months: number): string {
  const yrs = Math.floor(months / 12);
  const mos = months % 12;
  if (yrs > 0 && mos > 0) return `${yrs} thn ${mos} bln`;
  if (yrs > 0) return `${yrs} thn`;
  return `${mos} bln`;
}

export function ExtraPaymentSection({
  form,
  totalMonths,
  embedded = false,
}: ExtraPaymentSectionProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [extraMonthly, setExtraMonthly] = useState(0);
  const [lumpSumAmount, setLumpSumAmount] = useState(0);
  const [lumpSumMonth, setLumpSumMonth] = useState(12);

  const clampedLumpMonth = Math.min(Math.max(1, totalMonths || 1), Math.max(1, lumpSumMonth));

  const result = useMemo(
    () =>
      calculateExtraPayment(form, {
        extraMonthly,
        lumpSumAmount,
        lumpSumMonth: clampedLumpMonth,
      }),
    [form, extraMonthly, lumpSumAmount, clampedLumpMonth],
  );

  const isActive = extraMonthly > 0 || lumpSumAmount > 0;

  if (totalMonths <= 0 || form.pinjaman.jumlah <= 0) return null;

  const body = (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="extraMonthly" className="text-xs font-semibold">
            Tambahan Cicilan / Bulan
          </Label>
          <NumericFormat
            id="extraMonthly"
            customInput={Input}
            className="h-10 text-sm font-semibold bg-background tabular-nums"
            value={extraMonthly}
            prefix="Rp "
            allowNegative={false}
            thousandSeparator="."
            decimalSeparator=","
            onValueChange={(values) => setExtraMonthly(values.floatValue ?? 0)}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="lumpSumAmount" className="text-xs font-semibold">
            Pelunasan Sebagian (Lump Sum)
          </Label>
          <NumericFormat
            id="lumpSumAmount"
            customInput={Input}
            className="h-10 text-sm font-semibold bg-background tabular-nums"
            value={lumpSumAmount}
            prefix="Rp "
            allowNegative={false}
            thousandSeparator="."
            decimalSeparator=","
            onValueChange={(values) => setLumpSumAmount(values.floatValue ?? 0)}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="lumpSumMonth" className="text-xs font-semibold">
            Pada Bulan ke- (1–{totalMonths})
          </Label>
          <NumericFormat
            id="lumpSumMonth"
            customInput={Input}
            className="h-10 text-sm font-semibold bg-background tabular-nums"
            value={clampedLumpMonth}
            prefix="Bulan "
            allowNegative={false}
            decimalScale={0}
            onValueChange={(values) => setLumpSumMonth(values.floatValue ?? 1)}
          />
        </div>
      </div>

      {isActive ? (
        <div className="p-3.5 rounded-md bg-emerald-500/10 border border-emerald-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="text-sm font-bold text-emerald-800 dark:text-emerald-200 tabular-nums">
              {result.monthsSaved > 0
                ? `Lunas ${formatDuration(result.monthsSaved)} lebih cepat, hemat bunga ${idrFormatter.format(result.interestSaved)}`
                : `Hemat bunga ${idrFormatter.format(result.interestSaved)}`}
            </p>
            <div className="flex flex-wrap gap-2 text-xs text-emerald-700 dark:text-emerald-300/90 tabular-nums">
              <span className="px-2 py-0.5 rounded bg-background/80 border border-emerald-500/20">
                Tenor: {formatDuration(result.originalMonths)} →{" "}
                <strong>{formatDuration(result.newMonths)}</strong>
              </span>
              <span className="px-2 py-0.5 rounded bg-background/80 border border-emerald-500/20">
                Total Bunga: {idrFormatter.format(result.originalInterest)} →{" "}
                <strong>{idrFormatter.format(result.newInterest)}</strong>
              </span>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 text-xs gap-1.5 shrink-0 self-start sm:self-center"
            onClick={() => {
              setExtraMonthly(0);
              setLumpSumAmount(0);
              setLumpSumMonth(12);
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </Button>
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">
          Masukkan nominal tambahan di atas untuk menghitung penghematan bunga dan percepatan lunas.
        </p>
      )}
    </div>
  );

  if (embedded) {
    return (
      <div className="p-4 sm:p-5 space-y-4">
        <div className="space-y-0.5">
          <h2 className="text-base font-bold text-foreground">Simulasi Pelunasan Dipercepat</h2>
          <p className="text-xs text-muted-foreground">
            Lihat efek tambahan cicilan bulanan atau pelunasan sebagian terhadap tenor &amp; total
            bunga.
          </p>
        </div>
        {body}
      </div>
    );
  }

  return (
    <Card className="border bg-card overflow-hidden">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className="w-full p-4 sm:px-5 flex items-center justify-between gap-4 text-left hover:bg-muted/30 transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-9 w-9 rounded-md bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <FastForward className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm sm:text-base font-bold text-foreground">
                Simulasi Pelunasan Dipercepat (Opsional)
              </h2>
              {isActive && result.interestSaved > 0 && (
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 tabular-nums">
                  Hemat {idrFormatter.format(result.interestSaved)}
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground truncate">
              Lihat efek tambahan cicilan bulanan atau pelunasan sebagian terhadap tenor &amp; total
              bunga.
            </p>
          </div>
        </div>
        {isOpen ? (
          <ChevronUp className="h-4 w-4 text-muted-foreground shrink-0" aria-hidden="true" />
        ) : (
          <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" aria-hidden="true" />
        )}
      </button>

      {isOpen && (
        <div className="px-4 sm:px-5 pb-4 sm:pb-5 pt-3 border-t animate-in fade-in slide-in-from-top-1 duration-200">
          {body}
        </div>
      )}
    </Card>
  );
}
