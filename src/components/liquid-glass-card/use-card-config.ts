import { useCallback, useEffect, useState } from "react";
import { DEFAULT_CONFIG, STORAGE_KEY, hydrateConfig, type CardConfig } from "./config";

function readStored(): CardConfig | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return hydrateConfig(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function useCardConfig() {
  const [draft, setDraft] = useState<CardConfig>(DEFAULT_CONFIG);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const stored = readStored();
    if (stored) setDraft(stored);
    setHydrated(true);
  }, []);

  const save = useCallback((cfg: CardConfig) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
      return true;
    } catch {
      return false;
    }
  }, []);

  const reset = useCallback(() => {
    setDraft(DEFAULT_CONFIG);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* noop */
    }
  }, []);

  return { config: draft, setConfig: setDraft, save, reset, hydrated };
}
