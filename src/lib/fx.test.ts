import { describe, expect, it } from "vite-plus/test";
import {
  FALLBACK_IDR_PER_CURRENCY,
  computeIdrPerCurrency,
  convertFromIdr,
  convertToIdr,
  formatCurrency,
} from "@/lib/fx";

describe("fx helpers", () => {
  it("computes IDR per currency from USD-based Frankfurter rates", () => {
    const rates = computeIdrPerCurrency({
      IDR: 16_000,
      SGD: 1.3333,
      EUR: 0.92,
      AUD: 1.5,
    });

    expect(rates.IDR).toBe(1);
    expect(rates.USD).toBe(16_000);
    expect(rates.SGD).toBe(Math.round(16_000 / 1.3333));
    expect(rates.EUR).toBe(Math.round(16_000 / 0.92));
    expect(rates.AUD).toBe(Math.round(16_000 / 1.5));
  });

  it("falls back safely when rates are missing or zero", () => {
    const rates = computeIdrPerCurrency({
      IDR: 0,
      SGD: -1,
    });

    expect(rates.IDR).toBe(1);
    expect(rates.USD).toBe(FALLBACK_IDR_PER_CURRENCY.USD);
    expect(rates.SGD).toBe(FALLBACK_IDR_PER_CURRENCY.SGD);
    expect(rates.EUR).toBe(FALLBACK_IDR_PER_CURRENCY.EUR);
    expect(rates.AUD).toBe(FALLBACK_IDR_PER_CURRENCY.AUD);
  });

  it("converts amounts to and from IDR accurately", () => {
    const rates = { ...FALLBACK_IDR_PER_CURRENCY, USD: 16_000 };
    expect(convertToIdr(2_500, "USD", rates)).toBe(40_000_000);
    expect(convertToIdr(15_000_000, "IDR", rates)).toBe(15_000_000);
    expect(convertFromIdr(32_000_000, "USD", rates)).toBe(2_000);
    expect(convertFromIdr(-500, "USD", rates)).toBe(0);
  });

  it("formats currency values with expected prefix", () => {
    expect(formatCurrency(2_500, "USD")).toBe("$ 2.500");
    expect(formatCurrency(15_000_000, "IDR")).toBe("Rp 15.000.000");
  });
});
