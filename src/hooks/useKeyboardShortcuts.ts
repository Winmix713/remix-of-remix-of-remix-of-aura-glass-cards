import { useEffect } from "react";

interface ShortcutConfig {
  onSave?: () => void;
  onUndo?: () => void;
  onRedo?: () => void;
  onTogglePreview?: () => void;
}

export function useKeyboardShortcuts(config: ShortcutConfig) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isCtrlOrCmd = e.ctrlKey || e.metaKey;

      // Ctrl+S: Save
      if (isCtrlOrCmd && e.key === "s") {
        e.preventDefault();
        config.onSave?.();
      }

      // Ctrl+Z: Undo
      if (isCtrlOrCmd && e.key === "z" && !e.shiftKey) {
        e.preventDefault();
        config.onUndo?.();
      }

      // Ctrl+Shift+Z or Ctrl+Y: Redo
      if ((isCtrlOrCmd && e.shiftKey && e.key === "z") || (isCtrlOrCmd && e.key === "y")) {
        e.preventDefault();
        config.onRedo?.();
      }

      // Space: Toggle preview (only if not typing in input)
      if (e.code === "Space" && !isInputElement(e.target as HTMLElement)) {
        e.preventDefault();
        config.onTogglePreview?.();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [config]);
}

function isInputElement(el: HTMLElement): boolean {
  const tag = el.tagName.toLowerCase();
  return tag === "input" || tag === "textarea" || el.contentEditable === "true";
}

// Helper to format shortcuts for display
export function formatShortcut(key: string, platform: "mac" | "windows" = "windows"): string {
  const modKey = platform === "mac" ? "⌘" : "Ctrl";
  const shiftKey = "Shift";

  const shortcuts: Record<string, string> = {
    save: `${modKey}+S`,
    undo: `${modKey}+Z`,
    redo: `${modKey}+${shiftKey}+Z`,
    preview: "Space",
  };

  return shortcuts[key] || key;
}
