import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export interface YearlyBreakdown {
  year: number;
  totalAngsuran: number;
  totalPokok: number;
  totalBunga: number;
  endingSaldo: number;
  phase: "fixed" | "floating" | "mixed";
}

interface AmortizationChartProps {
  data: YearlyBreakdown[];
  formatter: Intl.NumberFormat;
  onSelectYear?: (year: number) => void;
  embedded?: boolean;
}

function formatCompactIdr(value: number): string {
  if (value >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(1)}M`;
  if (value >= 1_000_000) return `${Math.round(value / 1_000_000)}Jt`;
  return `${Math.round(value / 1_000)}Rb`;
}

export function AmortizationChart({
  data,
  formatter,
  onSelectYear,
  embedded = false,
}: AmortizationChartProps) {
  const [hoveredYear, setHoveredYear] = useState<number | null>(null);
  const [pinnedYear, setPinnedYear] = useState<number | null>(null);

  const maxAnnualPayment = useMemo(() => {
    if (data.length === 0) return 1;
    return Math.max(...data.map((d) => d.totalPokok + d.totalBunga), 1);
  }, [data]);

  const maxBalance = useMemo(() => {
    if (data.length === 0) return 1;
    const initialBalance = data[0].endingSaldo + data[0].totalPokok;
    return Math.max(initialBalance, ...data.map((d) => d.endingSaldo), 1);
  }, [data]);

  const floatingStartYear = useMemo(() => {
    const firstFloatingIdx = data.findIndex((d) => d.phase === "floating" || d.phase === "mixed");
    return firstFloatingIdx > 0 ? data[firstFloatingIdx].year : null;
  }, [data]);

  const crossoverYear = useMemo(() => {
    const found = data.find((d) => d.totalPokok > d.totalBunga);
    return found ? found.year : null;
  }, [data]);

  const activeYear = hoveredYear ?? pinnedYear;

  const activeItem = useMemo(() => {
    if (activeYear !== null) {
      return data.find((d) => d.year === activeYear) || data[0];
    }
    return data[0];
  }, [data, activeYear]);

  const balancePoints = useMemo(() => {
    if (data.length === 0) return [];
    const n = data.length;
    return data.map((d, idx) => {
      const x = ((idx + 0.5) / n) * 100;
      const y = 100 - Math.min(100, Math.max(0, (d.endingSaldo / maxBalance) * 96));
      return { year: d.year, x, y };
    });
  }, [data, maxBalance]);

  const polylinePoints = useMemo(
    () => balancePoints.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(" "),
    [balancePoints],
  );

  const activeBalancePoint = useMemo(() => {
    if (!activeItem) return null;
    return balancePoints.find((p) => p.year === activeItem.year) ?? null;
  }, [balancePoints, activeItem]);

  if (data.length === 0) return null;

  const content = (
    <>
      <CardHeader className="pb-3 flex flex-row items-center justify-between gap-4 flex-wrap">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <CardTitle className="text-base font-bold">Porsi Pokok vs. Bunga per Tahun</CardTitle>
            {crossoverYear && (
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-primary/10 text-primary">
                Pokok &gt; Bunga mulai Thn ke-{crossoverYear}
              </span>
            )}
          </div>
          {floatingStartYear && (
            <p className="text-xs text-muted-foreground">
              Perubahan pada tahun ke-{floatingStartYear} menandai dimulainya masa bunga floating.
            </p>
          )}
        </div>
        <div className="flex items-center gap-4 text-xs font-medium flex-wrap">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-primary inline-block" aria-hidden="true" />
            Pokok
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-amber-500 inline-block" aria-hidden="true" />
            Bunga
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-3.5 border-t-2 border-dashed border-foreground/70 inline-block"
              aria-hidden="true"
            />
            Sisa Pinjaman
          </span>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <figure className="space-y-2">
          <div className="flex gap-3">
            {/* Y-axis reference labels */}
            <div
              className="flex flex-col justify-between h-36 py-1 text-[10px] font-medium text-muted-foreground tabular-nums select-none shrink-0 text-right w-9"
              aria-hidden="true"
            >
              <span>{formatCompactIdr(maxAnnualPayment)}</span>
              <span>{formatCompactIdr(maxAnnualPayment / 2)}</span>
              <span>0</span>
            </div>

            {/* Bars + horizontal reference lines + balance overlay */}
            <div
              className="relative flex-1 h-36 flex items-end gap-1 sm:gap-1.5 pt-2 pb-0 border-b border-border"
              role="group"
              aria-label={`Grafik komposisi pembayaran pokok dan bunga selama ${data.length} tahun`}
            >
              <div
                className="pointer-events-none absolute inset-x-0 top-2 border-t border-dashed border-border/50"
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-border/50"
                aria-hidden="true"
              />

              {data.map((item) => {
                const total = item.totalPokok + item.totalBunga;
                const totalHeightPct = Math.max(4, (total / maxAnnualPayment) * 100);
                const pokokPct = total > 0 ? (item.totalPokok / total) * 100 : 0;
                const bungaPct = total > 0 ? (item.totalBunga / total) * 100 : 0;
                const isActive = activeItem?.year === item.year;
                const isFloatingStart = item.year === floatingStartYear;

                return (
                  <button
                    key={item.year}
                    type="button"
                    onClick={() => setPinnedYear((prev) => (prev === item.year ? null : item.year))}
                    onMouseEnter={() => setHoveredYear(item.year)}
                    onFocus={() => setHoveredYear(item.year)}
                    onMouseLeave={() => setHoveredYear(null)}
                    onBlur={() => setHoveredYear(null)}
                    aria-pressed={pinnedYear === item.year}
                    className={`relative flex-1 h-full flex flex-col justify-end items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-t transition-opacity ${
                      activeYear !== null && !isActive ? "opacity-45" : "opacity-100"
                    }`}
                    aria-label={`Tahun ${item.year}: Pokok ${formatter.format(item.totalPokok)}, Bunga ${formatter.format(item.totalBunga)}, Sisa Pinjaman ${formatter.format(item.endingSaldo)}`}
                  >
                    {isFloatingStart && (
                      <span
                        className="absolute -top-4 text-[9px] font-semibold text-amber-600 dark:text-amber-400 whitespace-nowrap"
                        aria-hidden="true"
                      >
                        Floating
                      </span>
                    )}
                    <div
                      className={`w-full max-w-[26px] flex flex-col-reverse rounded-t-[2px] overflow-hidden transition-all duration-300 ${
                        isFloatingStart ? "ring-1 ring-amber-500/50" : ""
                      } ${pinnedYear === item.year ? "ring-2 ring-primary" : ""}`}
                      style={{ height: `${totalHeightPct}%` }}
                    >
                      <div
                        className="w-full bg-primary transition-all duration-300"
                        style={{ height: `${pokokPct}%` }}
                      />
                      <div
                        className="w-full bg-amber-500 transition-all duration-300"
                        style={{ height: `${bungaPct}%` }}
                      />
                    </div>
                  </button>
                );
              })}

              {/* Remaining Balance SVG Overlay */}
              {balancePoints.length > 1 && (
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
                  aria-hidden="true"
                >
                  <polyline
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeDasharray="3 2"
                    vectorEffect="non-scaling-stroke"
                    className="text-foreground/60"
                    points={polylinePoints}
                  />
                  {activeBalancePoint && (
                    <circle
                      cx={activeBalancePoint.x}
                      cy={activeBalancePoint.y}
                      r="3"
                      vectorEffect="non-scaling-stroke"
                      className="fill-background stroke-foreground"
                      strokeWidth="2"
                    />
                  )}
                </svg>
              )}
            </div>
          </div>

          <div className="flex justify-between text-[11px] font-medium text-muted-foreground tabular-nums pl-12">
            <span>Thn 1</span>
            {data.length > 2 && <span>Thn {Math.ceil(data.length / 2)}</span>}
            <span>Thn {data.length}</span>
          </div>

          {activeItem && (
            <figcaption className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-2.5 rounded-md bg-muted/40 border text-xs tabular-nums">
              <div>
                <div className="flex items-center gap-1.5">
                  <p className="text-[11px] font-medium text-muted-foreground">Periode</p>
                  {pinnedYear === activeItem.year && (
                    <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded bg-primary/15 text-primary">
                      Terkunci
                    </span>
                  )}
                </div>
                <p className="font-semibold text-foreground mt-0.5">
                  Tahun ke-{activeItem.year} (
                  {activeItem.phase === "mixed"
                    ? "Transisi"
                    : activeItem.phase === "fixed"
                      ? "Fixed"
                      : "Floating"}
                  )
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-muted-foreground">Pokok / Tahun</p>
                <p className="font-semibold text-primary mt-0.5">
                  {formatter.format(activeItem.totalPokok)}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-muted-foreground">Bunga / Tahun</p>
                <p className="font-semibold text-amber-600 dark:text-amber-400 mt-0.5">
                  {formatter.format(activeItem.totalBunga)}
                </p>
              </div>
              <div className="flex items-end justify-between gap-2">
                <div>
                  <p className="text-[11px] font-medium text-muted-foreground">Sisa Pinjaman</p>
                  <p className="font-semibold text-foreground mt-0.5">
                    {formatter.format(activeItem.endingSaldo)}
                  </p>
                </div>
                {onSelectYear && (
                  <button
                    type="button"
                    onClick={() => onSelectYear(activeItem.year)}
                    className="text-[11px] font-semibold text-primary hover:underline underline-offset-2 shrink-0"
                  >
                    Lihat di tabel
                  </button>
                )}
              </div>
            </figcaption>
          )}
        </figure>
      </CardContent>
    </>
  );

  if (embedded) return <div>{content}</div>;

  return <Card className="border bg-card">{content}</Card>;
}
