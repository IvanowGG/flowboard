import type { AppState } from '../types';
import { reducer, type Action } from './reducer';

export const HISTORY_LIMIT = 50;

export interface History {
  past: AppState[];
  present: AppState;
  future: AppState[];
}

export type HistoryAction = Action | { type: 'history/undo' } | { type: 'history/redo' };

/** Actions that only change what is being viewed and should not be undoable. */
const NON_UNDOABLE = new Set<Action['type']>(['board/select']);

/** Wraps the app reducer with bounded undo/redo. */
export function historyReducer(history: History, action: HistoryAction): History {
  switch (action.type) {
    case 'history/undo': {
      const previous = history.past.at(-1);
      if (!previous) return history;
      return {
        past: history.past.slice(0, -1),
        present: previous,
        future: [history.present, ...history.future],
      };
    }
    case 'history/redo': {
      const [next, ...future] = history.future;
      if (!next) return history;
      return { past: [...history.past, history.present], present: next, future };
    }
    default: {
      const present = reducer(history.present, action);
      if (present === history.present) return history;
      if (NON_UNDOABLE.has(action.type)) return { ...history, present };
      return {
        past: [...history.past, history.present].slice(-HISTORY_LIMIT),
        present,
        future: [],
      };
    }
  }
}

export const initHistory = (present: AppState): History => ({ past: [], present, future: [] });
