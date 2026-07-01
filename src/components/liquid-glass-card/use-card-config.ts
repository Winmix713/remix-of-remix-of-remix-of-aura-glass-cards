import { useCallback, useEffect, useState } from "react";
import { DEFAULT_CONFIG, STORAGE_KEY, type CardConfig } from "./config";

function readStored(): CardConfig | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CardConfig>;
    // shallow merge to survive schema additions
    return {
      ...DEFAULT_CONFIG,
      ...parsed,
      content: { ...DEFAULT_CONFIG.content, ...(parsed.content ?? {}) },
      image: { ...DEFAULT_CONFIG.image, ...(parsed.image ?? {}) },
      style: { ...DEFAULT_CONFIG.style, ...(parsed.style ?? {}) },
      rarity: parsed.rarity ?? DEFAULT_CONFIG.rarity,
    };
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
