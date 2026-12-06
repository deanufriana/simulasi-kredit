import { Loader2 } from "lucide-react";

export function Loader() {
  return (
    <div className="w-full flex-1 min-h-[400px] flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-primary" aria-hidden="true" />
        <p className="text-sm font-medium text-muted-foreground">Memuat...</p>
      </div>
    </div>
  );
}
