import { useCallback, useReducer } from "react";
import type { CardConfig } from "@/components/liquid-glass-card/config";

interface HistoryState {
  past: CardConfig[];
  present: CardConfig;
  future: CardConfig[];
}

type HistoryAction =
  | { type: "PUSH"; payload: CardConfig }
  | { type: "UNDO" }
  | { type: "REDO" }
  | { type: "RESET"; payload: CardConfig };

const MAX_HISTORY = 50;

function historyReducer(state: HistoryState, action: HistoryAction): HistoryState {
  switch (action.type) {
    case "PUSH": {
      return {
        past: [...state.past, state.present].slice(-MAX_HISTORY),
        present: action.payload,
        future: [],
      };
    }
    case "UNDO": {
      if (state.past.length === 0) return state;
      const previous = state.past[state.past.length - 1];
      return {
        past: state.past.slice(0, -1),
        present: previous,
        future: [state.present, ...state.future].slice(0, MAX_HISTORY),
      };
    }
    case "REDO": {
      if (state.future.length === 0) return state;
      const next = state.future[0];
      return {
        past: [...state.past, state.present].slice(-MAX_HISTORY),
        present: next,
        future: state.future.slice(1),
      };
    }
    case "RESET": {
      return {
        past: [],
        present: action.payload,
        future: [],
      };
    }
    default:
      return state;
  }
}

export function useCardHistory(initialConfig: CardConfig) {
  const [history, dispatch] = useReducer(historyReducer, {
    past: [],
    present: initialConfig,
    future: [],
  });

  const push = useCallback((newConfig: CardConfig) => {
    dispatch({ type: "PUSH", payload: newConfig });
  }, []);

  const undo = useCallback(() => {
    dispatch({ type: "UNDO" });
  }, []);

  const redo = useCallback(() => {
    dispatch({ type: "REDO" });
  }, []);

  const reset = useCallback((config: CardConfig) => {
    dispatch({ type: "RESET", payload: config });
  }, []);

  const canUndo = history.past.length > 0;
  const canRedo = history.future.length > 0;

  return {
    config: history.present,
    push,
    undo,
    redo,
    reset,
    canUndo,
    canRedo,
  };
}
