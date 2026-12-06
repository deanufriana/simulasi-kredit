import type { SheetData } from "write-excel-file/browser";
import { yearToMonth } from "@/constant/formula";
import type { AmortizationRow, InterestMethod, KprForm } from "@/lib/kpr";

/**
 * Exports the amortization schedule as a formula-driven Excel (.xlsx) workbook.
 */
export async function exportKprExcel(
  form: KprForm,
  tableAngsuran: AmortizationRow[],
  fixMonthsCount: number,
): Promise<void> {
  const method: InterestMethod = form.method ?? "annuity";
  const currencyFmt = '"Rp"#,##0';
  const percentFmt = "0.00%";
  const totalMonths = yearToMonth({ ...form.pinjaman, per: form.per });
  const fixMonths = yearToMonth({ ...form.bungaFix, per: form.per });
  const lastTableRow = 14 + tableAngsuran.length;

  const isAnnuity = method === "annuity";
  const methodLabel =
    method === "flat"
      ? "Bunga Flat"
      : method === "effective"
        ? "Bunga Efektif (Menurun)"
        : "Anuitas (Fixed + Floating)";

  const sheetData: SheetData = [
    [
      {
        value: "SIMULASI KREDIT (SMART SPREADSHEET)",
        fontWeight: "bold",
        fontSize: 16,
        align: "center",
        span: 5,
      } as any,
    ],
    [
      { value: "INPUT DATA PINJAMAN (Dapat diubah)", fontWeight: "bold", fontSize: 12 },
      null,
      null,
      null,
      null,
      null,
      null,
      { value: "Metode", textColor: "#94A3B8" },
      { value: methodLabel, fontWeight: "bold" },
    ],
    [
      { value: "Plafon Pinjaman", fontWeight: "bold" },
      {
        type: Number,
        value: form.pinjaman.jumlah,
        format: currencyFmt,
        backgroundColor: "#F1F5F9",
        borderStyle: "thin",
      },
    ],
    [
      { value: "Tenor Total (Bulan)", fontWeight: "bold" },
      {
        type: Number,
        value: totalMonths,
        format: "0",
        backgroundColor: "#F1F5F9",
        borderStyle: "thin",
      },
      ...(isAnnuity
        ? [
            null,
            null,
            null,
            null,
            null,
            { value: "Angsuran Fix", textColor: "#94A3B8" },
            {
              type: "Formula" as const,
              value: "IF(B4<=0, 0, IF(B5>0, ROUND(PMT(B5/12, B4, -B3), 0), ROUND(B3/B4, 0)))",
              format: currencyFmt,
            },
          ]
        : []),
    ],
    [
      { value: isAnnuity ? "Suku Bunga Fixed (%)" : "Suku Bunga / Tahun (%)", fontWeight: "bold" },
      {
        type: Number,
        value: form.bungaFix.percentage / 100,
        format: percentFmt,
        backgroundColor: "#F1F5F9",
        borderStyle: "thin",
      },
      ...(isAnnuity
        ? [
            null,
            null,
            null,
            null,
            null,
            { value: "Saldo Akhir Fix", textColor: "#94A3B8" },
            {
              type: "Formula" as const,
              value:
                "IF(B6<=0, B3, IF(B5>0, ROUND(FV(B5/12, B6, I4, -B3), 0), ROUND(B3 - I4*B6, 0)))",
              format: currencyFmt,
            },
          ]
        : []),
    ],
    isAnnuity
      ? [
          { value: "Masa Fixed (Bulan)", fontWeight: "bold" },
          {
            type: Number,
            value: fixMonths,
            format: "0",
            backgroundColor: "#F1F5F9",
            borderStyle: "thin",
          },
          null,
          null,
          null,
          null,
          null,
          { value: "Angsuran Floating", textColor: "#94A3B8" },
          {
            type: "Formula",
            value:
              "IF(B4<=B6, 0, IF(B7>0, ROUND(PMT(B7/12, B4-B6, -I5), 0), ROUND(I5/(B4-B6), 0)))",
            format: currencyFmt,
          },
        ]
      : [
          { value: "Pokok / Bulan", textColor: "#64748B" },
          { type: "Formula", value: "IF(B4>0, ROUND(B3/B4, 0), 0)", format: currencyFmt },
        ],
    isAnnuity
      ? [
          { value: "Suku Bunga Floating (%)", fontWeight: "bold" },
          {
            type: Number,
            value: form.bungaFloating.percentage / 100,
            format: percentFmt,
            backgroundColor: "#F1F5F9",
            borderStyle: "thin",
          },
        ]
      : [],
    [],
    [{ value: "RINGKASAN ESTIMASI", fontWeight: "bold", fontSize: 12 }],
    [
      { value: "Total Bunga" },
      { type: "Formula", value: `SUM(C15:C${lastTableRow})`, format: currencyFmt },
    ],
    [
      { value: "Total Pembayaran" },
      {
        type: "Formula",
        value: "B3 + B10",
        format: currencyFmt,
        fontWeight: "bold",
        textColor: "#059669",
      },
    ],
    [
      { value: "Rasio Bunga terhadap Pokok" },
      {
        type: "Formula",
        value: "IF(B3>0, B10/B3, 0)",
        format: "0.0%",
        fontStyle: "italic",
        textColor: "#64748B",
      },
    ],
    [],
    ["Bulan", "Angsuran", "Bunga", "Pokok", "Sisa Pinjaman"].map((header) => ({
      value: header,
      fontWeight: "bold" as const,
      textColor: "#FFFFFF",
      backgroundColor: "#0F172A",
      align: "center" as const,
    })),
  ];

  tableAngsuran.forEach((item, index) => {
    const rowIdx = 15 + index;
    const prevSaldoRef = index === 0 ? "B3" : `E${rowIdx - 1}`;
    const isTransitionRow =
      isAnnuity &&
      fixMonthsCount > 0 &&
      fixMonthsCount < tableAngsuran.length &&
      item.atMonth === fixMonthsCount;

    const borderProps = isTransitionRow
      ? { bottomBorderStyle: "medium" as const, bottomBorderColor: "#059669" }
      : {};

    if (method === "flat") {
      sheetData.push([
        {
          type: Number,
          value: item.atMonth,
          align: "center",
          fontWeight: "bold",
          textColor: "#64748B",
        },
        { type: "Formula", value: `C${rowIdx} + D${rowIdx}`, format: currencyFmt },
        { type: "Formula", value: "ROUND($B$3 * $B$5 / 12, 0)", format: currencyFmt },
        { type: "Formula", value: "IF($B$4>0, ROUND($B$3 / $B$4, 0), 0)", format: currencyFmt },
        {
          type: "Formula",
          value: `MAX(0, ROUND(${prevSaldoRef} - D${rowIdx}, 0))`,
          format: currencyFmt,
        },
      ]);
      return;
    }

    if (method === "effective") {
      sheetData.push([
        {
          type: Number,
          value: item.atMonth,
          align: "center",
          fontWeight: "bold",
          textColor: "#64748B",
        },
        { type: "Formula", value: `C${rowIdx} + D${rowIdx}`, format: currencyFmt },
        { type: "Formula", value: `ROUND(${prevSaldoRef} * $B$5 / 12, 0)`, format: currencyFmt },
        { type: "Formula", value: "IF($B$4>0, ROUND($B$3 / $B$4, 0), 0)", format: currencyFmt },
        {
          type: "Formula",
          value: `MAX(0, ROUND(${prevSaldoRef} - D${rowIdx}, 0))`,
          format: currencyFmt,
        },
      ]);
      return;
    }

    sheetData.push([
      {
        type: Number,
        value: item.atMonth,
        align: "center",
        fontWeight: "bold",
        textColor: "#64748B",
        ...borderProps,
      },
      {
        type: "Formula",
        value: `IF(A${rowIdx}<=$B$6, $I$4, $I$6)`,
        format: currencyFmt,
        ...borderProps,
      },
      {
        type: "Formula",
        value: `ROUND(${prevSaldoRef} * (IF(A${rowIdx}<=$B$6, $B$5, $B$7) / 12), 0)`,
        format: currencyFmt,
        ...borderProps,
      },
      {
        type: "Formula",
        value: `B${rowIdx} - C${rowIdx}`,
        format: currencyFmt,
        ...borderProps,
      },
      {
        type: "Formula",
        value: `ROUND(${prevSaldoRef} - D${rowIdx}, 0)`,
        format: currencyFmt,
        ...borderProps,
      },
    ]);
  });

  const { default: writeXlsxFile } = await import("write-excel-file/browser");
  await writeXlsxFile(sheetData, {
    columns: [{ width: 26 }, { width: 22 }, { width: 22 }, { width: 22 }, { width: 25 }],
  }).toFile(`Simulasi_Kredit_${new Date().toISOString().split("T")[0]}.xlsx`);
}
