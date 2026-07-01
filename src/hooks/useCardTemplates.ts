import { useCallback, useEffect, useState } from "react";
import type { CardConfig } from "@/components/liquid-glass-card/config";

export interface SavedTemplate {
  id: string;
  name: string;
  config: CardConfig;
  createdAt: number;
}

const STORAGE_KEY = "card-studio-templates";

export function useCardTemplates() {
  const [templates, setTemplates] = useState<SavedTemplate[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Load templates from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        setTemplates(JSON.parse(stored));
      }
    } catch (err) {
      console.error("Failed to load templates:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Save templates to localStorage
  const saveToStorage = useCallback((newTemplates: SavedTemplate[]) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newTemplates));
      setTemplates(newTemplates);
    } catch (err) {
      console.error("Failed to save templates:", err);
    }
  }, []);

  const saveTemplate = useCallback(
    (name: string, config: CardConfig) => {
      const id = `template-${Date.now()}`;
      const newTemplate: SavedTemplate = {
        id,
        name,
        config,
        createdAt: Date.now(),
      };
      const updated = [...templates, newTemplate];
      saveToStorage(updated);
      return id;
    },
    [templates, saveToStorage],
  );

  const deleteTemplate = useCallback(
    (id: string) => {
      const updated = templates.filter((t) => t.id !== id);
      saveToStorage(updated);
    },
    [templates, saveToStorage],
  );

  const updateTemplate = useCallback(
    (id: string, name: string, config: CardConfig) => {
      const updated = templates.map((t) =>
        t.id === id ? { ...t, name, config, createdAt: Date.now() } : t,
      );
      saveToStorage(updated);
    },
    [templates, saveToStorage],
  );

  const getTemplate = useCallback((id: string) => {
    return templates.find((t) => t.id === id);
  }, [templates]);

  return {
    templates,
    isLoading,
    saveTemplate,
    deleteTemplate,
    updateTemplate,
    getTemplate,
  };
}

// Built-in presets
export const BUILTIN_TEMPLATES: SavedTemplate[] = [
  {
    id: "preset-legendary-dark",
    name: "Legendary Dark",
    createdAt: Date.now(),
    config: {
      rarity: "legendary",
      content: {
        title: "Legendary",
        titleSmall: "The",
        titleAccent: "Dark",
      },
      image: { src: "default", kind: "default" },
      style: {
        radius: 32,
        fontDisplay: "Fraunces",
        fontSans: "Inter",
        titleGradient: ["#fff4d2", "#ffd98f", "#c98a2a"] as [string, string, string],
        borderGradient: ["#df9a36", "#965719"] as [string, string],
        holoIntensity: 1.2,
        particleDensity: 1.5,
      },
      layers: {} as any,
    },
  },
  {
    id: "preset-rare-glow",
    name: "Rare Glow",
    createdAt: Date.now(),
    config: {
      rarity: "rare",
      content: {
        title: "Rare",
        titleSmall: "The",
        titleAccent: "Glow",
      },
      image: { src: "default", kind: "default" },
      style: {
        radius: 28,
        fontDisplay: "Playfair Display",
        fontSans: "Inter",
        titleGradient: ["#e6faff", "#9bdcff", "#3a8fd9"] as [string, string, string],
        borderGradient: ["#3a8fd9", "#0e3a6b"] as [string, string],
        holoIntensity: 0.8,
        particleDensity: 1.2,
      },
      layers: {} as any,
    },
  },
  {
    id: "preset-epic-storm",
    name: "Epic Storm",
    createdAt: Date.now(),
    config: {
      rarity: "epic",
      content: {
        title: "Epic",
        titleSmall: "The",
        titleAccent: "Storm",
      },
      image: { src: "default", kind: "default" },
      style: {
        radius: 30,
        fontDisplay: "Manrope",
        fontSans: "Space Grotesk",
        titleGradient: ["#f8e2ff", "#d9a8ff", "#8a3fd1"] as [string, string, string],
        borderGradient: ["#8a3fd1", "#4a1080"] as [string, string],
        holoIntensity: 1,
        particleDensity: 1.8,
      },
      layers: {} as any,
    },
  },
  {
    id: "preset-common-frost",
    name: "Common Frost",
    createdAt: Date.now(),
    config: {
      rarity: "common",
      content: {
        title: "Common",
        titleSmall: "The",
        titleAccent: "Frost",
      },
      image: { src: "default", kind: "default" },
      style: {
        radius: 24,
        fontDisplay: "Cinzel",
        fontSans: "Inter",
        titleGradient: ["#f1f3f5", "#c2cad2", "#6f7986"] as [string, string, string],
        borderGradient: ["#6f7986", "#2c3038"] as [string, string],
        holoIntensity: 0.5,
        particleDensity: 0.8,
      },
      layers: {} as any,
    },
  },
];
