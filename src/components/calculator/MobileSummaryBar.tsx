import { Button } from "@/components/ui/button";
import { idrFormatter } from "@/lib/utils";

interface MobileSummaryBarProps {
  hasFloatingPhase: boolean;
  firstInstallment: number;
  floatingInstallment: number;
}

export function MobileSummaryBar({
  hasFloatingPhase,
  firstInstallment,
  floatingInstallment,
}: MobileSummaryBarProps) {
  return (
    <div className="fixed bottom-0 inset-x-0 z-40 lg:hidden border-t bg-card/95 backdrop-blur-md px-4 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="text-[11px] font-medium text-muted-foreground truncate">
          {hasFloatingPhase ? "Cicilan Fixed / bln" : "Cicilan / bln"}
        </p>
        <div className="flex items-baseline gap-2 flex-wrap">
          <span className="text-base font-bold text-primary tabular-nums">
            {idrFormatter.format(firstInstallment)}
          </span>
          {hasFloatingPhase && (
            <span className="text-[11px] font-medium text-amber-600 dark:text-amber-400 tabular-nums">
              → {idrFormatter.format(floatingInstallment)}
            </span>
          )}
        </div>
      </div>
      <Button
        type="button"
        size="sm"
        className="h-9 px-3 text-xs font-semibold shrink-0"
        onClick={() =>
          document.getElementById("ringkasan-cicilan")?.scrollIntoView({ behavior: "smooth" })
        }
      >
        Ringkasan
      </Button>
    </div>
  );
}
