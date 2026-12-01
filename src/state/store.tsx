import { createContext, useContext, useEffect, useMemo, useReducer, type ReactNode } from 'react';
import { createId } from '../lib/id';
import type { AppState, Card, Column, Id, Label, LabelColor } from '../types';
import { historyReducer, initHistory } from './history';
import { createSeedState } from './seed';
import { loadState, saveState } from './storage';

export interface BoardActions {
  addBoard(title: string): Id;
  renameBoard(id: Id, title: string): void;
  deleteBoard(id: Id): void;
  selectBoard(id: Id): void;
  addColumn(boardId: Id, title: string): Id;
  updateColumn(id: Id, patch: Partial<Pick<Column, 'title' | 'wipLimit'>>): void;
  deleteColumn(boardId: Id, id: Id): void;
  moveColumn(boardId: Id, id: Id, toIndex: number): void;
  addCard(columnId: Id, title: string): Id;
  updateCard(id: Id, patch: Partial<Pick<Card, 'title' | 'description' | 'labelIds' | 'dueDate'>>): void;
  deleteCard(id: Id): void;
  addChecklistItem(cardId: Id, text: string): void;
  toggleChecklistItem(cardId: Id, id: Id): void;
  updateChecklistItem(cardId: Id, id: Id, text: string): void;
  removeChecklistItem(cardId: Id, id: Id): void;
  moveChecklistItem(cardId: Id, id: Id, toIndex: number): void;
  moveCard(id: Id, toColumnId: Id, toIndex: number): void;
  addLabel(boardId: Id, name: string, color: LabelColor): Label;
  updateLabel(boardId: Id, id: Id, patch: Partial<Omit<Label, 'id'>>): void;
  deleteLabel(boardId: Id, id: Id): void;
  replaceState(state: AppState): void;
  undo(): void;
  redo(): void;
}

interface StoreValue {
  state: AppState;
  actions: BoardActions;
  canUndo: boolean;
  canRedo: boolean;
}

const StoreContext = createContext<StoreValue | null>(null);

interface BoardProviderProps {
  children: ReactNode;
  /** Initial state override (tests). Defaults to localStorage, then the welcome board. */
  initialState?: AppState;
}

export function BoardProvider({ children, initialState }: BoardProviderProps) {
  const [history, dispatch] = useReducer(historyReducer, undefined, () =>
    initHistory(initialState ?? loadState() ?? createSeedState()),
  );
  const state = history.present;

  useEffect(() => {
    saveState(state);
  }, [state]);

  const actions = useMemo<BoardActions>(() => {
    const now = () => new Date().toISOString();
    return {
      addBoard(title) {
        const id = createId();
        dispatch({ type: 'board/add', id, title, now: now() });
        return id;
      },
      renameBoard: (id, title) => dispatch({ type: 'board/rename', id, title }),
      deleteBoard: (id) => dispatch({ type: 'board/delete', id }),
      selectBoard: (id) => dispatch({ type: 'board/select', id }),
      addColumn(boardId, title) {
        const id = createId();
        dispatch({ type: 'column/add', boardId, id, title });
        return id;
      },
      updateColumn: (id, patch) => dispatch({ type: 'column/update', id, patch }),
      deleteColumn: (boardId, id) => dispatch({ type: 'column/delete', boardId, id }),
      moveColumn: (boardId, id, toIndex) => dispatch({ type: 'column/move', boardId, id, toIndex }),
      addCard(columnId, title) {
        const id = createId();
        dispatch({ type: 'card/add', columnId, id, title, now: now() });
        return id;
      },
      updateCard: (id, patch) => dispatch({ type: 'card/update', id, patch, now: now() }),
      deleteCard: (id) => dispatch({ type: 'card/delete', id }),
      addChecklistItem: (cardId, text) =>
        dispatch({ type: 'checklist/add', cardId, id: createId(), text, now: now() }),
      toggleChecklistItem: (cardId, id) => dispatch({ type: 'checklist/toggle', cardId, id, now: now() }),
      updateChecklistItem: (cardId, id, text) =>
        dispatch({ type: 'checklist/update', cardId, id, text, now: now() }),
      removeChecklistItem: (cardId, id) => dispatch({ type: 'checklist/remove', cardId, id, now: now() }),
      moveChecklistItem: (cardId, id, toIndex) =>
        dispatch({ type: 'checklist/move', cardId, id, toIndex, now: now() }),
      moveCard: (id, toColumnId, toIndex) => dispatch({ type: 'card/move', id, toColumnId, toIndex }),
      addLabel(boardId, name, color) {
        const label = { id: createId(), name, color };
        dispatch({ type: 'label/add', boardId, label });
        return label;
      },
      updateLabel: (boardId, id, patch) => dispatch({ type: 'label/update', boardId, id, patch }),
      deleteLabel: (boardId, id) => dispatch({ type: 'label/delete', boardId, id }),
      replaceState: (next) => dispatch({ type: 'state/replace', state: next }),
      undo: () => dispatch({ type: 'history/undo' }),
      redo: () => dispatch({ type: 'history/redo' }),
    };
  }, []);

  const value = useMemo<StoreValue>(
    () => ({ state, actions, canUndo: history.past.length > 0, canRedo: history.future.length > 0 }),
    [state, actions, history.past.length, history.future.length],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components -- hook lives next to its provider
export function useStore(): StoreValue {
  const value = useContext(StoreContext);
  if (!value) throw new Error('useStore must be used inside <BoardProvider>');
  return value;
}
