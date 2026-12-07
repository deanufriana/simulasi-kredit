import { Fragment } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { AmortizationRow, InterestMethod, YearlyBreakdown } from "@/lib/kpr";
import { idrFormatter } from "@/lib/utils";

interface AmortizationScheduleTableProps {
  tableAngsuran: AmortizationRow[];
  yearlyBreakdown: YearlyBreakdown[];
  loanAmount: number;
  method: InterestMethod;
  expandedYears: Set<number>;
  onToggleYear: (year: number) => void;
  onReset: () => void;
}

export function AmortizationScheduleTable({
  tableAngsuran,
  yearlyBreakdown,
  loanAmount,
  method,
  expandedYears,
  onToggleYear,
  onReset,
}: AmortizationScheduleTableProps) {
  if (tableAngsuran.length === 0 || loanAmount <= 0) {
    return (
      <div className="p-8 text-center space-y-3">
        <p className="text-sm text-muted-foreground">
          Masukkan plafon pinjaman dan tenor lebih dari 0 untuk melihat jadwal angsuran.
        </p>
        <Button variant="outline" size="sm" onClick={onReset}>
          Gunakan Nilai Awal
        </Button>
      </div>
    );
  }

  return (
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
                  onClick={() => onToggleYear(item.year)}
                  className="cursor-pointer hover:bg-muted/40 transition-colors"
                >
                  <TableCell className="text-center px-4 py-2">
                    <div className="flex flex-col items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleYear(item.year);
                        }}
                        aria-expanded={isExpanded}
                        className="inline-flex items-center gap-1 font-bold tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
                      >
                        {isExpanded ? (
                          <ChevronDown className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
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
  );
}
