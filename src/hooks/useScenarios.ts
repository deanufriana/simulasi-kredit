import { useEffect, useState } from "react";
import type { KprForm, Scenario } from "@/lib/kpr";

const SCENARIOS_STORAGE_KEY = "kpr_sim_scenarios";

function loadInitialScenarios(): Scenario[] {
  try {
    const saved = localStorage.getItem(SCENARIOS_STORAGE_KEY);
    if (!saved) return [];
    const parsed: unknown = JSON.parse(saved);
    return Array.isArray(parsed) ? (parsed as Scenario[]) : [];
  } catch {
    return [];
  }
}

export function useScenarios() {
  const [scenarios, setScenarios] = useState<Scenario[]>(loadInitialScenarios);
  const [selectedScenarioIds, setSelectedScenarioIds] = useState<string[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(SCENARIOS_STORAGE_KEY, JSON.stringify(scenarios));
    } catch {
      // Ignore storage quota or restricted-mode errors
    }
  }, [scenarios]);

  const saveScenario = (
    name: string,
    form: KprForm,
    results: { installment: number; totalInterest: number; totalPayment: number },
  ) => {
    const newScenario: Scenario = {
      id: crypto.randomUUID(),
      name,
      form: structuredClone(form),
      results,
    };
    setScenarios((prev) => [...prev, newScenario]);
  };

  const deleteScenario = (id: string) => {
    setScenarios((prev) => prev.filter((s) => s.id !== id));
    setSelectedScenarioIds((prev) => prev.filter((sid) => sid !== id));
  };

  const toggleComparison = (id: string, onCompareAdd?: () => void) => {
    setSelectedScenarioIds((prev) => {
      const isAdding = !prev.includes(id);
      if (isAdding) {
        onCompareAdd?.();
      }
      return isAdding ? [...prev, id] : prev.filter((sid) => sid !== id);
    });
  };

  return {
    scenarios,
    selectedScenarioIds,
    saveScenario,
    deleteScenario,
    toggleComparison,
  };
}
