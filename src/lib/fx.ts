import { useEffect, useState } from "react";

export type CurrencyCode = "IDR" | "USD" | "SGD" | "EUR" | "AUD";

export interface CurrencyMeta {
  code: CurrencyCode;
  symbol: string;
  prefix: string;
  sliderMin: number;
  sliderMax: number;
  sliderStep: number;
  minLabel: string;
  maxLabel: string;
  defaultIncome: number;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyMeta> = {
  IDR: {
    code: "IDR",
    symbol: "Rp",
    prefix: "Rp ",
    sliderMin: 3_000_000,
    sliderMax: 100_000_000,
    sliderStep: 1_000_000,
    minLabel: "Rp 3 Jt",
    maxLabel: "Rp 100 Jt",
    defaultIncome: 15_000_000,
  },
  USD: {
    code: "USD",
    symbol: "$",
    prefix: "$ ",
    sliderMin: 500,
    sliderMax: 15_000,
    sliderStep: 100,
    minLabel: "$ 500",
    maxLabel: "$ 15.000",
    defaultIncome: 2_500,
  },
  SGD: {
    code: "SGD",
    symbol: "S$",
    prefix: "S$ ",
    sliderMin: 500,
    sliderMax: 20_000,
    sliderStep: 100,
    minLabel: "S$ 500",
    maxLabel: "S$ 20.000",
    defaultIncome: 3_500,
  },
  EUR: {
    code: "EUR",
    symbol: "€",
    prefix: "€ ",
    sliderMin: 500,
    sliderMax: 15_000,
    sliderStep: 100,
    minLabel: "€ 500",
    maxLabel: "€ 15.000",
    defaultIncome: 2_500,
  },
  AUD: {
    code: "AUD",
    symbol: "A$",
    prefix: "A$ ",
    sliderMin: 500,
    sliderMax: 20_000,
    sliderStep: 100,
    minLabel: "A$ 500",
    maxLabel: "A$ 20.000",
    defaultIncome: 3_500,
  },
};

export const CURRENCY_LIST: CurrencyCode[] = ["IDR", "USD", "SGD", "EUR", "AUD"];

export const FALLBACK_IDR_PER_CURRENCY: Record<CurrencyCode, number> = {
  IDR: 1,
  USD: 16_200,
  SGD: 12_100,
  EUR: 17_500,
  AUD: 10_500,
};

const FX_CACHE_KEY = "kpr_fx_rates_v1";
const FX_CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
const FRANKFURTER_URL = "https://api.frankfurter.app/latest?from=USD&to=IDR,SGD,AUD,EUR";

interface CachedFxPayload {
  rates: Record<CurrencyCode, number>;
  date: string;
  fetchedAt: number;
}

export function computeIdrPerCurrency(
  usdRates: Record<string, number>,
): Record<CurrencyCode, number> {
  const idrPerUsd =
    typeof usdRates.IDR === "number" && Number.isFinite(usdRates.IDR) && usdRates.IDR > 0
      ? usdRates.IDR
      : FALLBACK_IDR_PER_CURRENCY.USD;

  const rateFor = (code: Exclude<CurrencyCode, "IDR" | "USD">): number => {
    const perUsd = usdRates[code];
    if (typeof perUsd === "number" && Number.isFinite(perUsd) && perUsd > 0) {
      return Math.round(idrPerUsd / perUsd);
    }
    return FALLBACK_IDR_PER_CURRENCY[code];
  };

  return {
    IDR: 1,
    USD: Math.round(idrPerUsd),
    SGD: rateFor("SGD"),
    EUR: rateFor("EUR"),
    AUD: rateFor("AUD"),
  };
}

export function convertToIdr(
  amount: number,
  currency: CurrencyCode,
  rates: Record<CurrencyCode, number>,
): number {
  const safeAmount = Math.max(0, amount);
  const rate = rates[currency] ?? FALLBACK_IDR_PER_CURRENCY[currency];
  return Math.round(safeAmount * rate);
}

export function convertFromIdr(
  amountIdr: number,
  currency: CurrencyCode,
  rates: Record<CurrencyCode, number>,
): number {
  const safeAmount = Math.max(0, amountIdr);
  const rate = rates[currency] ?? FALLBACK_IDR_PER_CURRENCY[currency];
  if (rate <= 0) return 0;
  return safeAmount / rate;
}

export function formatCurrency(amount: number, currency: CurrencyCode): string {
  const rounded = currency === "IDR" ? Math.round(amount) : Math.round(amount);
  const formatted = new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 0,
  }).format(rounded);
  return `${CURRENCIES[currency].prefix}${formatted}`;
}

function readCachedFx(): CachedFxPayload | null {
  try {
    const raw = localStorage.getItem(FX_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedFxPayload>;
    if (
      !parsed ||
      typeof parsed.fetchedAt !== "number" ||
      typeof parsed.date !== "string" ||
      !parsed.rates
    ) {
      return null;
    }
    if (Date.now() - parsed.fetchedAt > FX_CACHE_TTL_MS) return null;
    return parsed as CachedFxPayload;
  } catch {
    return null;
  }
}

export function useFxRates() {
  const [state, setState] = useState<{
    rates: Record<CurrencyCode, number>;
    date: string | null;
    loading: boolean;
    isFallback: boolean;
  }>(() => {
    const cached = typeof window !== "undefined" ? readCachedFx() : null;
    if (cached) {
      return {
        rates: cached.rates,
        date: cached.date,
        loading: false,
        isFallback: false,
      };
    }
    return {
      rates: FALLBACK_IDR_PER_CURRENCY,
      date: null,
      loading: true,
      isFallback: true,
    };
  });

  useEffect(() => {
    const cached = readCachedFx();
    if (cached) return;

    const controller = new AbortController();

    fetch(FRANKFURTER_URL, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<{ date?: string; rates?: Record<string, number> }>;
      })
      .then((json) => {
        if (!json.rates) throw new Error("Missing rates");
        const nextRates = computeIdrPerCurrency(json.rates);
        const date = typeof json.date === "string" ? json.date : null;
        try {
          localStorage.setItem(
            FX_CACHE_KEY,
            JSON.stringify({
              rates: nextRates,
              date: date ?? "",
              fetchedAt: Date.now(),
            } satisfies CachedFxPayload),
          );
        } catch {
          // Ignore storage quota errors
        }
        setState({
          rates: nextRates,
          date,
          loading: false,
          isFallback: false,
        });
      })
      .catch((err) => {
        if (err instanceof Error && err.name === "AbortError") return;
        setState((prev) => ({
          ...prev,
          loading: false,
          isFallback: true,
        }));
      });

    return () => controller.abort();
  }, []);

  return state;
}
