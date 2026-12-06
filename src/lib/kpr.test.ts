import { describe, expect, it } from "vite-plus/test";
import {
  DEFAULT_FORM,
  calculateAffordability,
  calculateAmortization,
  parseFormFromSearchParams,
  type KprForm,
} from "@/lib/kpr";

describe("calculateAmortization", () => {
  it("computes standard fixed + floating loan reaching zero balance", () => {
    const rows = calculateAmortization(DEFAULT_FORM);
    expect(rows).toHaveLength(180);
    expect(rows[0].jumlahAngsuran).toBeGreaterThan(0);
    expect(rows[36].jumlahAngsuran).toBeGreaterThan(rows[0].jumlahAngsuran);
    expect(rows[rows.length - 1].saldoPokok).toBeCloseTo(0, 2);
  });

  it("handles 0-year fixed period (pure floating) using full principal", () => {
    const form: KprForm = {
      per: "year",
      pinjaman: { jumlah: 500_000_000, periode: 10 },
      bungaFix: { percentage: 5.5, periode: 0, total: 0 },
      bungaFloating: { percentage: 12, periode: 10, total: 0 },
    };
    const rows = calculateAmortization(form);
    expect(rows).toHaveLength(120);
    expect(rows[0].jumlahAngsuran).toBeGreaterThan(7_000_000);
    expect(rows[0].angsuranPokok).toBeGreaterThan(0);
    expect(rows[rows.length - 1].saldoPokok).toBeCloseTo(0, 2);
  });

  it("handles full-fixed loan with no floating phase", () => {
    const form: KprForm = {
      per: "year",
      pinjaman: { jumlah: 300_000_000, periode: 5 },
      bungaFix: { percentage: 6, periode: 5, total: 0 },
      bungaFloating: { percentage: 12, periode: 0, total: 0 },
    };
    const rows = calculateAmortization(form);
    expect(rows).toHaveLength(60);
    expect(rows[59].jumlahAngsuran).toBeCloseTo(rows[0].jumlahAngsuran, 2);
    expect(rows[59].saldoPokok).toBeCloseTo(0, 2);
  });

  it("handles 0% interest across both phases", () => {
    const form: KprForm = {
      per: "year",
      pinjaman: { jumlah: 120_000_000, periode: 10 },
      bungaFix: { percentage: 0, periode: 3, total: 0 },
      bungaFloating: { percentage: 0, periode: 7, total: 0 },
    };
    const rows = calculateAmortization(form);
    expect(rows).toHaveLength(120);
    expect(rows[0].jumlahAngsuran).toBeCloseTo(1_000_000, 2);
    expect(rows[0].angsuranBunga).toBe(0);
    expect(rows[119].saldoPokok).toBeCloseTo(0, 2);
  });
});

describe("parseFormFromSearchParams", () => {
  it("preserves decimal interest rates and computes floating tenor", () => {
    const params = new URLSearchParams({
      jumlah: "600000000",
      per: "year",
      tenor: "20",
      fixRate: "3.99",
      fixTenor: "3",
      floatRate: "11.5",
    });
    const parsed = parseFormFromSearchParams(params);
    expect(parsed).not.toBeNull();
    expect(parsed?.bungaFix.percentage).toBe(3.99);
    expect(parsed?.bungaFloating.percentage).toBe(11.5);
    expect(parsed?.bungaFloating.periode).toBe(17);
  });

  it("returns null when no calculator params are present", () => {
    expect(parseFormFromSearchParams(new URLSearchParams())).toBeNull();
  });
});

describe("calculateAffordability", () => {
  it("computes max loan and property price for valid income", () => {
    const res = calculateAffordability({
      income: 20_000_000,
      debts: 1_000_000,
      dp: 100_000_000,
      rate: 5.5,
      tenor: 15,
    });
    expect(res.maxInstallment).toBe(5_000_000);
    expect(res.maxLoan).toBeGreaterThan(600_000_000);
    expect(res.maxPropertyPrice).toBeCloseTo(res.maxLoan + 100_000_000, 2);
    expect(res.dti).toBeCloseTo(30, 5);
  });

  it("returns 0 DTI (not NaN/Infinity) when income is 0", () => {
    const res = calculateAffordability({
      income: 0,
      debts: 500_000,
      dp: 50_000_000,
      rate: 5.5,
      tenor: 15,
    });
    expect(res.maxInstallment).toBe(0);
    expect(res.maxLoan).toBe(0);
    expect(res.dti).toBe(0);
    expect(Number.isFinite(res.dti)).toBe(true);
  });

  it("returns 0 maxLoan when tenor is 0 and clamps negative inputs", () => {
    const res = calculateAffordability({
      income: -10_000_000,
      debts: -500_000,
      dp: -20_000_000,
      rate: -5,
      tenor: 0,
    });
    expect(res.maxInstallment).toBe(0);
    expect(res.maxLoan).toBe(0);
    expect(res.maxPropertyPrice).toBe(0);
    expect(res.dti).toBe(0);
  });
});
