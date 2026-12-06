import { ArrowRightLeft, Check, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Scenario } from "@/lib/kpr";
import { idrFormatter } from "@/lib/utils";

interface ScenarioComparisonProps {
  scenarios: Scenario[];
  selectedScenarioIds: string[];
  onLoad: (scenario: Scenario) => void;
  onToggleCompare: (id: string) => void;
  onDelete: (id: string) => void;
}

export function ScenarioComparison({
  scenarios,
  selectedScenarioIds,
  onLoad,
  onToggleCompare,
  onDelete,
}: ScenarioComparisonProps) {
  if (scenarios.length === 0) return null;

  const selectedScenarios = scenarios.filter((s) => selectedScenarioIds.includes(s.id));
  const maxPayment =
    selectedScenarios.length > 0
      ? Math.max(...selectedScenarios.map((s) => s.results.totalPayment))
      : 0;

  return (
    <section aria-labelledby="saved-scenarios-heading" className="space-y-6 pt-6 border-t">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 id="saved-scenarios-heading" className="text-2xl font-bold tracking-tight">
            Skenario Tersimpan
          </h2>
          <p className="text-sm text-muted-foreground">
            Klik skenario untuk memuat, atau pilih 2+ skenario untuk membandingkan.
          </p>
        </div>
        <div className="text-xs font-medium px-3 py-1 rounded-md bg-muted text-muted-foreground self-start">
          {scenarios.length} Skenario
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {scenarios.map((s) => {
          const isSelected = selectedScenarioIds.includes(s.id);
          return (
            <Card
              key={s.id}
              className={`group relative overflow-hidden transition-colors hover:border-primary/50 ${
                isSelected ? "border-primary bg-primary/5" : ""
              }`}
            >
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start gap-2">
                  <button
                    type="button"
                    onClick={() => onLoad(s)}
                    className="min-w-0 flex-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-md"
                  >
                    <CardTitle className="text-sm font-bold truncate">{s.name}</CardTitle>
                    <p className="text-xs text-muted-foreground font-medium mt-1 tabular-nums">
                      {idrFormatter.format(s.form.pinjaman.jumlah)} · {s.form.pinjaman.periode}{" "}
                      {s.form.per === "year" ? "Thn" : "Bln"}
                    </p>
                  </button>
                  <div className="flex gap-1 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Bandingkan skenario ${s.name}`}
                      aria-pressed={isSelected}
                      className={`h-9 w-9 ${isSelected ? "text-primary" : "text-muted-foreground"}`}
                      onClick={() => onToggleCompare(s.id)}
                    >
                      <ArrowRightLeft className="h-4 w-4" aria-hidden="true" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Hapus skenario ${s.name}`}
                      className="h-9 w-9 text-muted-foreground hover:text-destructive"
                      onClick={() => onDelete(s.id)}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <button
                  type="button"
                  onClick={() => onLoad(s)}
                  className="w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-md"
                >
                  <p className="text-lg font-bold text-primary tabular-nums">
                    {idrFormatter.format(s.results.installment)}
                  </p>
                  <p className="text-xs text-muted-foreground font-medium">Angsuran / Bulan</p>
                </button>
              </CardContent>
              {isSelected && (
                <div className="absolute top-0 right-0 p-1 pointer-events-none">
                  <div className="bg-primary text-primary-foreground rounded-bl-lg p-0.5">
                    <Check className="h-3 w-3" aria-hidden="true" />
                  </div>
                </div>
              )}
            </Card>
          );
        })}
      </div>

      {selectedScenarios.length > 1 && (
        <div className="space-y-4 pt-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <h3 className="text-lg font-bold tracking-tight flex items-center gap-2">
            <ArrowRightLeft className="h-4 w-4 text-primary" aria-hidden="true" />
            Perbandingan Skenario
          </h3>

          <Card className="border overflow-hidden bg-card">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead
                      scope="col"
                      className="w-[220px] text-xs font-semibold text-muted-foreground px-6 py-4"
                    >
                      Metrik Utama
                    </TableHead>
                    {selectedScenarios.map((s) => (
                      <TableHead
                        scope="col"
                        key={s.id}
                        className="text-center text-xs font-semibold text-muted-foreground px-6 py-4"
                      >
                        {s.name}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow className="hover:bg-transparent">
                    <TableCell className="font-semibold text-muted-foreground text-sm px-6 py-4">
                      Cicilan Bulanan
                    </TableCell>
                    {selectedScenarios.map((s) => (
                      <TableCell
                        key={s.id}
                        className="text-center font-bold text-primary text-base px-6 py-4 tabular-nums"
                      >
                        {idrFormatter.format(s.results.installment)}
                      </TableCell>
                    ))}
                  </TableRow>
                  <TableRow className="hover:bg-transparent">
                    <TableCell className="font-semibold text-muted-foreground text-sm px-6 py-4">
                      Total Bunga
                    </TableCell>
                    {selectedScenarios.map((s) => (
                      <TableCell
                        key={s.id}
                        className="text-center font-semibold text-amber-600 dark:text-amber-500 text-sm px-6 py-4 tabular-nums"
                      >
                        {idrFormatter.format(s.results.totalInterest)}
                      </TableCell>
                    ))}
                  </TableRow>
                  <TableRow className="hover:bg-transparent">
                    <TableCell className="font-semibold text-muted-foreground text-sm px-6 py-4">
                      Total Pembayaran
                    </TableCell>
                    {selectedScenarios.map((s) => (
                      <TableCell
                        key={s.id}
                        className="text-center font-bold text-base px-6 py-4 tabular-nums"
                      >
                        {idrFormatter.format(s.results.totalPayment)}
                      </TableCell>
                    ))}
                  </TableRow>
                  <TableRow className="bg-muted/30 hover:bg-muted/40">
                    <TableCell className="font-bold text-sm px-6 py-5 border-none">
                      Selisih Hemat
                    </TableCell>
                    {selectedScenarios.map((s) => {
                      const diff = maxPayment - s.results.totalPayment;
                      return (
                        <TableCell
                          key={s.id}
                          className="text-center px-6 py-5 border-none tabular-nums"
                        >
                          {diff > 0 ? (
                            <span className="font-bold text-emerald-600 dark:text-emerald-400 text-base">
                              Hemat {idrFormatter.format(diff)}
                            </span>
                          ) : (
                            <span className="text-muted-foreground/60 font-medium">-</span>
                          )}
                        </TableCell>
                      );
                    })}
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          </Card>
        </div>
      )}
    </section>
  );
}
