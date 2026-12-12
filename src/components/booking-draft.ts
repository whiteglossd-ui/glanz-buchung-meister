import { resetBookingChoice } from "./booking-choice";
import { useEffect, useState } from "react";

// Browser memory only: survives route changes, never persisted to disk or shared
// between server requests. File objects stay available while this tab is open.
const values = new Map<string, unknown>();
export const appliedBookingEntries = new Set<string>();

export function useBookingDraft<T>(key: string, fallback: T) {
  const state = useState<T>(() =>
    typeof window !== "undefined" && values.has(key) ? (values.get(key) as T) : fallback,
  );
  const value = state[0];
  useEffect(() => {
    values.set(key, value);
  }, [key, value]);
  return state;
}

export function clearBookingDraft(prefix?: string) {
  if (prefix) {
    for (const key of values.keys()) if (key.startsWith(prefix)) values.delete(key);
  } else {
    resetBookingChoice();
    values.clear();
    appliedBookingEntries.clear();
  }
}

export type Workshop = "horb" | "lossburg";

/**
 * Standortwahl im Entwurf (Review PR #43): bleibt erhalten, wenn der Kunde kurz
 * die Seite wechselt (z. B. Datenschutz) und zurückkommt. Der Entwurf merkt sich,
 * auf welcher Standortseite gewählt wurde; auf einer anderen Seite gilt deren Vorgabe.
 */
export function useWorkshopDraft(key: string, pageWorkshop: Workshop) {
  const [draft, setDraft] = useBookingDraft<{ page: Workshop; value: Workshop } | null>(key, null);
  const workshop = draft && draft.page === pageWorkshop ? draft.value : pageWorkshop;
  const setWorkshop = (value: Workshop) => setDraft({ page: pageWorkshop, value });
  return [workshop, setWorkshop] as const;
}
