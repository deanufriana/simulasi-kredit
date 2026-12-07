import type { ReactNode } from "react";
import * as Tabs from "@radix-ui/react-tabs";
import { Car, Home, Store, Wallet } from "lucide-react";
import { LOAN_TYPE_PRESETS, type LoanType } from "@/lib/kpr";

const LOAN_TYPE_LIST = Object.values(LOAN_TYPE_PRESETS);

const LOAN_TYPE_META: Record<LoanType, { title: string; hint: string; icon: typeof Home }> = {
  kpr: { title: "KPR", hint: "Properti · Anuitas", icon: Home },
  kendaraan: { title: "Kendaraan", hint: "Mobil/Motor · Flat", icon: Car },
  kta: { title: "KTA", hint: "Multiguna · Flat", icon: Wallet },
  kur: { title: "KUR", hint: "Usaha · Efektif", icon: Store },
};

interface LoanTypeTabsProps {
  loanType: LoanType;
  onSelectLoanType: (loanType: LoanType) => void;
  children: ReactNode;
}

export function LoanTypeTabs({ loanType, onSelectLoanType, children }: LoanTypeTabsProps) {
  return (
    <Tabs.Root
      value={loanType}
      onValueChange={(val) => onSelectLoanType(val as LoanType)}
      className="w-full"
    >
      <Tabs.List
        aria-label="Jenis pinjaman"
        className="grid grid-cols-2 sm:grid-cols-4 border-b gap-px bg-border"
      >
        {LOAN_TYPE_LIST.map((preset) => {
          const meta = LOAN_TYPE_META[preset.id];
          const Icon = meta.icon;
          const isActive = loanType === preset.id;
          return (
            <Tabs.Trigger
              key={preset.id}
              value={preset.id}
              className="px-3 sm:px-4 py-2.5 sm:py-3 text-left transition-colors flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary bg-muted text-muted-foreground hover:text-foreground hover:bg-muted/80 data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:border-b-2 data-[state=active]:border-primary"
            >
              <div
                className={`h-8 w-8 rounded-md flex items-center justify-center shrink-0 transition-colors ${
                  isActive ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold leading-tight truncate">{meta.title}</p>
                <p className="text-[11px] text-muted-foreground leading-tight truncate mt-0.5">
                  {meta.hint}
                </p>
              </div>
            </Tabs.Trigger>
          );
        })}
      </Tabs.List>
      <Tabs.Content value={loanType}>{children}</Tabs.Content>
    </Tabs.Root>
  );
}
