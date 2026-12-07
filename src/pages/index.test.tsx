// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import Index from "./index";

describe("Index page integration", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Network disabled in unit tests")));
    window.scrollTo = vi.fn();
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("renders default KPR simulation and switches to KTA preset on tab click", () => {
    render(
      <MemoryRouter>
        <Index />
      </MemoryRouter>,
    );

    expect(screen.getByRole("heading", { name: /Simulasi Kredit & Cicilan/i })).toBeTruthy();
    const loanInput = screen.getByLabelText("Plafon Pinjaman") as HTMLInputElement;
    expect(loanInput.value).toBe("Rp 500.000.000");

    const ktaTab = screen.getByRole("tab", { name: /KTA/i });
    fireEvent.mouseDown(ktaTab);
    fireEvent.click(ktaTab);

    expect((screen.getByLabelText("Plafon Pinjaman") as HTMLInputElement).value).toBe(
      "Rp 50.000.000",
    );
    expect(screen.getByText(/Preset KTA \/ Multiguna diterapkan\./i)).toBeTruthy();
  });

  it("hydrates form state from URL search params", () => {
    render(
      <MemoryRouter
        initialEntries={["/?type=kendaraan&method=flat&jumlah=150000000&tenor=4&fixRate=5"]}
      >
        <Index />
      </MemoryRouter>,
    );

    expect((screen.getByLabelText("Plafon Pinjaman") as HTMLInputElement).value).toBe(
      "Rp 150.000.000",
    );
    expect((screen.getByLabelText("Tenor Pinjaman") as HTMLInputElement).value).toBe("4 Tahun");
    expect(screen.getByText(/Suku Bunga \/ Tahun \(Flat\)/i)).toBeTruthy();
  });

  it("expands property DP calculator and updates plafon pinjaman when DP changes", () => {
    render(
      <MemoryRouter>
        <Index />
      </MemoryRouter>,
    );

    const toggleDp = screen.getByRole("button", { name: /Hitung dari harga properti & DP/i });
    fireEvent.click(toggleDp);

    const priceInput = screen.getByLabelText("Harga Properti") as HTMLInputElement;
    expect(priceInput.value).toBe("Rp 625.000.000");

    const dpInput = screen.getByLabelText("Uang Muka (DP)") as HTMLInputElement;
    fireEvent.change(dpInput, { target: { value: "40" } });

    expect((screen.getByLabelText("Plafon Pinjaman") as HTMLInputElement).value).toBe(
      "Rp 375.000.000",
    );
  });

  it("saves a named scenario and displays it in Skenario Tersimpan", () => {
    render(
      <MemoryRouter>
        <Index />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: /^Simpan$/i }));
    const nameInput = screen.getByLabelText("Nama skenario");
    fireEvent.change(nameInput, { target: { value: "KPR Rumah Pertama" } });
    fireEvent.click(screen.getByRole("button", { name: "Simpan skenario" }));

    expect(screen.getByRole("heading", { name: "Skenario Tersimpan" })).toBeTruthy();
    expect(screen.getByText("KPR Rumah Pertama")).toBeTruthy();
  });

  it("switches analytics tab to Jadwal Angsuran and renders yearly rows", () => {
    render(
      <MemoryRouter>
        <Index />
      </MemoryRouter>,
    );

    const scheduleTab = screen.getByRole("tab", { name: /Jadwal/i });
    fireEvent.mouseDown(scheduleTab);
    fireEvent.click(scheduleTab);

    expect(screen.getByRole("region", { name: "Tabel Jadwal Angsuran Kredit" })).toBeTruthy();
    expect(screen.getByText("Thn 1")).toBeTruthy();
  });
});
