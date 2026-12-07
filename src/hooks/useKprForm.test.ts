import { describe, expect, it } from "vite-plus/test";
import { kprFormReducer } from "@/hooks/useKprForm";
import { DEFAULT_FORM } from "@/lib/kpr";

describe("kprFormReducer", () => {
  it("converts tenors between year and month units while preserving floating remainder", () => {
    const inMonths = kprFormReducer(DEFAULT_FORM, { type: "SET_TENOR_UNIT", unit: "month" });
    expect(inMonths.per).toBe("month");
    expect(inMonths.pinjaman.periode).toBe(180);
    expect(inMonths.bungaFix.periode).toBe(36);
    expect(inMonths.bungaFloating.periode).toBe(144);

    const backToYears = kprFormReducer(inMonths, { type: "SET_TENOR_UNIT", unit: "year" });
    expect(backToYears.per).toBe("year");
    expect(backToYears.pinjaman.periode).toBe(15);
    expect(backToYears.bungaFix.periode).toBe(3);
    expect(backToYears.bungaFloating.periode).toBe(12);
  });

  it("clamps bungaFix.periode and zeros bungaFloating.periode when shrinking total tenor", () => {
    const shrunk = kprFormReducer(DEFAULT_FORM, {
      type: "SET_PINJAMAN",
      field: "periode",
      value: 2,
    });
    expect(shrunk.pinjaman.periode).toBe(2);
    expect(shrunk.bungaFix.periode).toBe(2);
    expect(shrunk.bungaFloating.periode).toBe(0);
  });

  it("sets fixed period to full tenor for flat/effective and restores default fixed period for annuity", () => {
    const flat = kprFormReducer(DEFAULT_FORM, { type: "SET_METHOD", method: "flat" });
    expect(flat.method).toBe("flat");
    expect(flat.bungaFix.periode).toBe(15);
    expect(flat.bungaFloating.periode).toBe(0);

    const backToAnnuity = kprFormReducer(
      {
        ...flat,
        bungaFix: { ...flat.bungaFix, periode: 0 },
      },
      { type: "SET_METHOD", method: "annuity" },
    );
    expect(backToAnnuity.method).toBe("annuity");
    expect(backToAnnuity.bungaFix.periode).toBe(3);
    expect(backToAnnuity.bungaFloating.periode).toBe(12);
  });

  it("applies rate preset scaled to current tenor unit", () => {
    const inMonths = kprFormReducer(DEFAULT_FORM, { type: "SET_TENOR_UNIT", unit: "month" });
    const withPreset = kprFormReducer(inMonths, {
      type: "APPLY_RATE_PRESET",
      fixRate: 3.99,
      fixYears: 3,
      floatRate: 11.5,
    });
    expect(withPreset.bungaFix.percentage).toBe(3.99);
    expect(withPreset.bungaFix.periode).toBe(36);
    expect(withPreset.bungaFloating.percentage).toBe(11.5);
    expect(withPreset.bungaFloating.periode).toBe(144);
  });
});
