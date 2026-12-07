import type { Dispatch } from "react";
import { Calendar } from "lucide-react";
import { NumericFormat } from "react-number-format";
import { PropertyDpCalculator } from "@/components/calculator/PropertyDpCalculator";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RangeSlider } from "@/components/ui/range-slider";
import type { KprFormAction } from "@/hooks/useKprForm";
import {
  LOAN_TYPE_PRESETS,
  RATE_PRESETS,
  TENOR_PRESETS_MONTHS,
  TENOR_PRESETS_YEARS,
  type InterestMethod,
  type KprForm,
} from "@/lib/kpr";

const INTEREST_METHODS: { id: InterestMethod; label: string }[] = [
  { id: "annuity", label: "Anuitas" },
  { id: "flat", label: "Flat" },
  { id: "effective", label: "Efektif" },
];

function formatCompactRp(value: number): string {
  if (value >= 1_000_000_000) {
    const num = value / 1_000_000_000;
    return `Rp ${Number.isInteger(num) ? num : num.toFixed(1)} M`;
  }
  return `Rp ${Math.round(value / 1_000_000)} Jt`;
}

interface LoanParameterFormProps {
  form: KprForm;
  dispatch: Dispatch<KprFormAction>;
  equivalentEffectiveRate: number;
  showPropertyMode: boolean;
  onTogglePropertyMode: () => void;
  propertyPrice: number;
  dpType: "percent" | "nominal";
  dpPercent: number;
  dpNominal: number;
  upfrontFeeRate: number;
  estimatedUpfrontFees: number;
  totalUpfrontCash: number;
  onPropertyPriceChange: (rawVal: string) => void;
  onDpTypeChange: (dpType: "percent" | "nominal") => void;
  onDpChange: (rawVal: string) => void;
  onMethodChange: (method: InterestMethod) => void;
}

export function LoanParameterForm({
  form,
  dispatch,
  equivalentEffectiveRate,
  showPropertyMode,
  onTogglePropertyMode,
  propertyPrice,
  dpType,
  dpPercent,
  dpNominal,
  upfrontFeeRate,
  estimatedUpfrontFees,
  totalUpfrontCash,
  onPropertyPriceChange,
  onDpTypeChange,
  onDpChange,
  onMethodChange,
}: LoanParameterFormProps) {
  const { loanType, method } = form;
  const activePreset = LOAN_TYPE_PRESETS[loanType];
  const isMonthUnit = form.per === "month";
  const tenorPresets = isMonthUnit ? TENOR_PRESETS_MONTHS : TENOR_PRESETS_YEARS;

  return (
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
                onClick={() => onMethodChange(m.id)}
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
            onClick={onTogglePropertyMode}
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
          <PropertyDpCalculator
            assetLabel={activePreset.assetLabel}
            propertyPrice={propertyPrice}
            dpType={dpType}
            dpPercent={dpPercent}
            dpNominal={dpNominal}
            upfrontFeeRate={upfrontFeeRate}
            estimatedUpfrontFees={estimatedUpfrontFees}
            totalUpfrontCash={totalUpfrontCash}
            onPropertyPriceChange={onPropertyPriceChange}
            onDpTypeChange={onDpTypeChange}
            onDpChange={onDpChange}
          />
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
              onValueChange={(values) =>
                dispatch({
                  type: "SET_PINJAMAN",
                  field: "jumlah",
                  value: values.floatValue ?? 0,
                })
              }
            />
            <RangeSlider
              min={5_000_000}
              max={activePreset.maxLoan}
              step={activePreset.loanStep}
              value={form.pinjaman.jumlah}
              onChange={(val) => dispatch({ type: "SET_PINJAMAN", field: "jumlah", value: val })}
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
                  onClick={() => dispatch({ type: "SET_TENOR_UNIT", unit: "year" })}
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
                  onClick={() => dispatch({ type: "SET_TENOR_UNIT", unit: "month" })}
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
                onValueChange={(values) =>
                  dispatch({
                    type: "SET_PINJAMAN",
                    field: "periode",
                    value: values.floatValue ?? 0,
                  })
                }
              />
            </div>
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {tenorPresets.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => dispatch({ type: "APPLY_TENOR_PRESET", tenor: val })}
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
                    dispatch({
                      type: "SET_BUNGA_FIX",
                      field: "percentage",
                      value: values.floatValue ?? 0,
                    })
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
                  onValueChange={(values) =>
                    dispatch({
                      type: "SET_BUNGA_FIX",
                      field: "periode",
                      value: values.floatValue ?? 0,
                    })
                  }
                />
                <p className="text-[11px] text-muted-foreground tabular-nums">
                  Sisa {form.bungaFloating.periode} {isMonthUnit ? "bln" : "thn"} bunga floating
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
                    dispatch({
                      type: "SET_BUNGA_FLOATING",
                      field: "percentage",
                      value: values.floatValue ?? 0,
                    })
                  }
                />
                <RangeSlider
                  min={0}
                  max={20}
                  step={0.25}
                  value={form.bungaFloating.percentage}
                  onChange={(val) =>
                    dispatch({
                      type: "SET_BUNGA_FLOATING",
                      field: "percentage",
                      value: val,
                    })
                  }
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
                      dispatch({
                        type: "SET_BUNGA_FIX",
                        field: "percentage",
                        value: values.floatValue ?? 0,
                      })
                    }
                  />
                </div>
                <div className="sm:col-span-8">
                  <RangeSlider
                    min={0}
                    max={25}
                    step={0.25}
                    value={form.bungaFix.percentage}
                    onChange={(val) =>
                      dispatch({
                        type: "SET_BUNGA_FIX",
                        field: "percentage",
                        value: val,
                      })
                    }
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
                  dispatch({
                    type: "APPLY_RATE_PRESET",
                    fixRate: preset.fixRate,
                    fixYears: preset.fixYears,
                    floatRate: preset.floatRate,
                  })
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
  );
}
