import { NumericFormat } from "react-number-format";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { idrFormatter } from "@/lib/utils";

interface PropertyDpCalculatorProps {
  assetLabel: string;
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
}

export function PropertyDpCalculator({
  assetLabel,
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
}: PropertyDpCalculatorProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-md bg-muted/35 border">
      <div className="space-y-1.5">
        <div className="h-7 flex items-center justify-between">
          <Label htmlFor="propertyPrice" className="text-xs font-semibold">
            {assetLabel}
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
          onValueChange={(values) => onPropertyPriceChange(values.value)}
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
              onClick={() => onDpTypeChange("percent")}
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
              onClick={() => onDpTypeChange("nominal")}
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
          onValueChange={(values) => onDpChange(values.value)}
        />
      </div>
      <div className="sm:col-span-2 pt-2.5 border-t border-border/60 flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
        <div className="text-muted-foreground">
          <span>DP: </span>
          <strong className="text-foreground">{idrFormatter.format(dpNominal)}</strong>
          <span className="mx-1.5">+</span>
          <span>Est. Biaya Akad &amp; Pajak (~{Math.round(upfrontFeeRate * 100)}%): </span>
          <strong className="text-foreground">{idrFormatter.format(estimatedUpfrontFees)}</strong>
        </div>
        <div className="font-semibold text-primary">
          Total Dana Awal: {idrFormatter.format(totalUpfrontCash)}
        </div>
      </div>
    </div>
  );
}
