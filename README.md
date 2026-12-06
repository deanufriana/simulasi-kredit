# Simulasi Kredit (KPR, Kendaraan, KTA & KUR)

Indonesian loan and mortgage calculator built with React, TypeScript, Vite+, and Tailwind CSS v4. Simulate annuity (fixed + floating), flat, and effective-rate loans, check affordability, compare scenarios, and export amortization schedules to Excel.

Live demo: [deanufriana.github.io/simulasi-kredit](https://deanufriana.github.io/simulasi-kredit/)

## Features

- **Multiple Loan Presets**: Quick presets for **KPR**, **Mobil / Motor (KKB)**, **KTA / Multiguna**, and **KUR / Usaha**, with `Tahun` or `Bulan` tenors.
- **3 Interest Methods**:
  - **Anuitas**: Fixed-rate promo followed by floating rate (with monthly jump calculation).
  - **Flat**: Constant principal and interest with equivalent annual effective rate conversion.
  - **Efektif (Menurun)**: Constant principal with declining interest based on remaining balance.
- **Asset Price & DP Mode**: Optionally calculate loan principal from property/vehicle price and down payment (% or nominal Rp).
- **Principal vs. Interest Chart**: Interactive yearly stacked bar chart highlighting fixed-to-floating transitions.
- **Yearly & Monthly Amortization Schedule**: Switch between yearly summaries and a full month-by-month breakdown.
- **Saved Scenarios & Comparison**: Save simulations to `localStorage`, reload them anytime, and compare multiple scenarios side-by-side.
- **Shareable Links**: Copy a URL with encoded simulation parameters to share or bookmark.
- **Formula-Driven Excel Export**: Export the full schedule to `.xlsx` using live Excel formulas (`PMT`, `FV`, `SUM`) so numbers recalculate if inputs are edited in Excel.
- **Affordability Calculator (Cek Jangkauan)**: Estimate maximum loan and purchase price based on monthly income, existing debts, down payment, and the 30% DTI rule.
- **Credit Guide**: Practical reference comparing Flat, Effective, and Annuity rates plus KPR fixed vs. floating concepts.
- **Light & Dark Mode**: Automatic system detection with a persistent theme toggle.

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) `>= 22`
- `npm`

### Installation

```bash
git clone https://github.com/deanufriana/simulasi-kredit.git
cd simulasi-kredit
npm install
npm run dev
```

### Scripts

| Command           | Description                               |
| ----------------- | ----------------------------------------- |
| `npm run dev`     | Start the local development server        |
| `npm run build`   | Type-check with `tsc` and build `dist/`   |
| `npm run preview` | Preview the production build locally      |
| `npm test`        | Run Vitest unit tests (`vp test run`)     |
| `npm run check`   | Format, lint, and type-check (`vp check`) |
| `npm run fmt`     | Auto-fix formatting and lint issues       |

## Project Structure

```text
src/
├── lib/
│   ├── kpr.ts            # Amortization, yearly breakdown, and DTI affordability math
│   ├── kpr.test.ts       # Unit tests for KPR calculations and URL parsing
│   ├── exportExcel.ts    # Lazy-loaded .xlsx generator with live Excel formulas
│   ├── theme.tsx         # Client-side light/dark/system theme provider
│   └── utils.ts          # Classname helper and shared IDR currency formatter
├── components/           # Navbar, Footer, AmortizationChart, ScenarioComparison, UI primitives
└── pages/                # Route pages: /, /jangkauan, /panduan, /tentang
```

## Tech Stack

- **React 19** + **TypeScript 6**
- **Vite+** (Vite 8, Rolldown, Vitest, Oxlint, Oxfmt)
- **Tailwind CSS v4** (`@tailwindcss/vite`, `tw-animate-css`)
- **Radix UI** + **Lucide Icons**
- **react-number-format** (`NumericFormat`)
- **write-excel-file** (lazy-loaded on export)

## License

MIT
