import { useEffect, useReducer } from "react";
import {
  DEFAULT_FORM,
  LOAN_TYPE_PRESETS,
  normalizeForm,
  parseFormFromSearchParams,
  type InterestMethod,
  type KprForm,
  type LoanType,
  type TenorUnit,
} from "@/lib/kpr";

const FORM_STORAGE_KEY = "kpr_simulator_form";

export type KprFormAction =
  | { type: "SET_PINJAMAN"; field: "jumlah" | "periode"; value: number }
  | { type: "SET_BUNGA_FIX"; field: "percentage" | "periode"; value: number }
  | { type: "SET_BUNGA_FLOATING"; field: "percentage"; value: number }
  | { type: "SELECT_LOAN_TYPE"; loanType: LoanType }
  | { type: "SET_METHOD"; method: InterestMethod }
  | { type: "SET_TENOR_UNIT"; unit: TenorUnit }
  | { type: "APPLY_TENOR_PRESET"; tenor: number }
  | { type: "APPLY_RATE_PRESET"; fixRate: number; fixYears: number; floatRate: number }
  | { type: "LOAD_FORM"; form: Partial<KprForm> }
  | { type: "RESET" };

function clampTenors(form: KprForm): KprForm {
  const totalTenor = Math.max(0, form.pinjaman.periode);
  const fixTenor = Math.min(totalTenor, Math.max(0, form.bungaFix.periode));
  return {
    ...form,
    pinjaman: { ...form.pinjaman, periode: totalTenor },
    bungaFix: { ...form.bungaFix, periode: fixTenor },
    bungaFloating: {
      ...form.bungaFloating,
      periode: Math.max(0, totalTenor - fixTenor),
    },
  };
}

export function kprFormReducer(state: KprForm, action: KprFormAction): KprForm {
  switch (action.type) {
    case "SET_PINJAMAN":
      return clampTenors({
        ...state,
        pinjaman: { ...state.pinjaman, [action.field]: action.value },
      });

    case "SET_BUNGA_FIX":
      return clampTenors({
        ...state,
        bungaFix: { ...state.bungaFix, [action.field]: action.value },
      });

    case "SET_BUNGA_FLOATING":
      return {
        ...state,
        bungaFloating: { ...state.bungaFloating, [action.field]: action.value },
      };

    case "SELECT_LOAN_TYPE":
      return structuredClone(LOAN_TYPE_PRESETS[action.loanType].defaultForm);

    case "SET_METHOD": {
      const fixPeriode =
        action.method === "annuity"
          ? Math.min(
              state.pinjaman.periode,
              state.bungaFix.periode || (state.per === "month" ? 36 : 3),
            )
          : state.pinjaman.periode;
      return clampTenors({
        ...state,
        method: action.method,
        bungaFix: { ...state.bungaFix, periode: fixPeriode },
      });
    }

    case "SET_TENOR_UNIT": {
      if (state.per === action.unit) return state;
      const nextPeriode =
        action.unit === "month"
          ? Math.max(1, Math.round(state.pinjaman.periode * 12))
          : Math.max(1, Math.round(state.pinjaman.periode / 12));
      const nextFix =
        action.unit === "month"
          ? Math.round(state.bungaFix.periode * 12)
          : Math.round(state.bungaFix.periode / 12);
      return clampTenors({
        ...state,
        per: action.unit,
        pinjaman: { ...state.pinjaman, periode: nextPeriode },
        bungaFix: { ...state.bungaFix, periode: nextFix },
      });
    }

    case "APPLY_TENOR_PRESET":
      return clampTenors({
        ...state,
        pinjaman: { ...state.pinjaman, periode: action.tenor },
      });

    case "APPLY_RATE_PRESET": {
      const targetFix = state.per === "month" ? action.fixYears * 12 : action.fixYears;
      return clampTenors({
        ...state,
        bungaFix: {
          ...state.bungaFix,
          percentage: action.fixRate,
          periode: targetFix,
        },
        bungaFloating: {
          ...state.bungaFloating,
          percentage: action.floatRate,
        },
      });
    }

    case "LOAD_FORM":
      return normalizeForm(action.form);

    case "RESET":
      return DEFAULT_FORM;
  }
}

function getInitialForm(searchParams: URLSearchParams): KprForm {
  const fromQuery = parseFormFromSearchParams(searchParams);
  if (fromQuery) return fromQuery;

  try {
    const saved = localStorage.getItem(FORM_STORAGE_KEY);
    if (saved) {
      return normalizeForm(JSON.parse(saved) as Partial<KprForm>);
    }
  } catch (e) {
    console.error("Failed to parse saved form", e);
  }
  return DEFAULT_FORM;
}

export function useKprForm(searchParams: URLSearchParams) {
  const [form, dispatch] = useReducer(kprFormReducer, searchParams, getInitialForm);

  useEffect(() => {
    const fromQuery = parseFormFromSearchParams(searchParams);
    if (fromQuery) {
      dispatch({ type: "LOAD_FORM", form: fromQuery });
    }
  }, [searchParams]);

  useEffect(() => {
    try {
      if (form === DEFAULT_FORM) {
        localStorage.removeItem(FORM_STORAGE_KEY);
      } else {
        localStorage.setItem(FORM_STORAGE_KEY, JSON.stringify(form));
      }
    } catch {
      // Ignore storage quota or restricted-mode errors
    }
  }, [form]);

  const resetFormStorage = () => {
    dispatch({ type: "RESET" });
  };

  return { form, dispatch, resetFormStorage };
}
