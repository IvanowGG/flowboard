import type { AppState, Board, Card, Column, Id, Label } from '../types';

export type Action =
  | { type: 'board/add'; id: Id; title: string; now: string }
  | { type: 'board/rename'; id: Id; title: string }
  | { type: 'board/delete'; id: Id }
  | { type: 'board/select'; id: Id }
  | { type: 'column/add'; boardId: Id; id: Id; title: string }
  | { type: 'column/update'; id: Id; patch: Partial<Pick<Column, 'title' | 'wipLimit'>> }
  | { type: 'column/delete'; boardId: Id; id: Id }
  | { type: 'column/move'; boardId: Id; id: Id; toIndex: number }
  | { type: 'card/add'; columnId: Id; id: Id; title: string; now: string }
  | {
      type: 'card/update';
      id: Id;
      patch: Partial<Pick<Card, 'title' | 'description' | 'labelIds' | 'dueDate'>>;
      now: string;
    }
  | { type: 'card/delete'; id: Id }
  | { type: 'checklist/add'; cardId: Id; id: Id; text: string; now: string }
  | { type: 'checklist/toggle'; cardId: Id; id: Id; now: string }
  | { type: 'checklist/update'; cardId: Id; id: Id; text: string; now: string }
  | { type: 'checklist/remove'; cardId: Id; id: Id; now: string }
  | { type: 'checklist/move'; cardId: Id; id: Id; toIndex: number; now: string }
  | { type: 'card/move'; id: Id; toColumnId: Id; toIndex: number }
  | { type: 'label/add'; boardId: Id; label: Label }
  | { type: 'label/update'; boardId: Id; id: Id; patch: Partial<Omit<Label, 'id'>> }
  | { type: 'label/delete'; boardId: Id; id: Id }
  | { type: 'state/replace'; state: AppState };

export const emptyState = (): AppState => ({
  version: 1,
  boardOrder: [],
  activeBoardId: null,
  boards: {},
  columns: {},
  cards: {},
});

/** Moves an item inside an array, clamping the target index. Returns a new array. */
export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list];
  const [item] = next.splice(from, 1);
  if (item === undefined) return next;
  const index = Math.max(0, Math.min(to, next.length));
  next.splice(index, 0, item);
  return next;
}

/** Returns the id of the column that currently holds a card. */
export function findColumnOfCard(state: AppState, cardId: Id): Id | undefined {
  return Object.values(state.columns).find((column) => column.cardIds.includes(cardId))?.id;
}

const omit = <T>(record: Record<Id, T>, ids: readonly Id[]): Record<Id, T> => {
  const next = { ...record };
  for (const id of ids) delete next[id];
  return next;
};

const updateBoard = (state: AppState, id: Id, fn: (board: Board) => Board): AppState => {
  const board = state.boards[id];
  return board ? { ...state, boards: { ...state.boards, [id]: fn(board) } } : state;
};

const updateCard = (state: AppState, id: Id, now: string, fn: (card: Card) => Card): AppState => {
  const card = state.cards[id];
  return card ? { ...state, cards: { ...state.cards, [id]: { ...fn(card), updatedAt: now } } } : state;
};

const updateColumn = (state: AppState, id: Id, fn: (column: Column) => Column): AppState => {
  const column = state.columns[id];
  return column ? { ...state, columns: { ...state.columns, [id]: fn(column) } } : state;
};

/** Pure reducer for all board, column, card and label changes. */
export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'board/add': {
      const board: Board = {
        id: action.id,
        title: action.title.trim() || 'Untitled board',
        columnIds: [],
        labels: [],
        createdAt: action.now,
      };
      return {
        ...state,
        boards: { ...state.boards, [board.id]: board },
        boardOrder: [...state.boardOrder, board.id],
        activeBoardId: board.id,
      };
    }

    case 'board/rename': {
      const title = action.title.trim();
      return title ? updateBoard(state, action.id, (b) => ({ ...b, title })) : state;
    }

    case 'board/delete': {
      const board = state.boards[action.id];
      if (!board) return state;
      const cardIds = board.columnIds.flatMap((cid) => state.columns[cid]?.cardIds ?? []);
      const boardOrder = state.boardOrder.filter((id) => id !== action.id);
      return {
        ...state,
        boards: omit(state.boards, [action.id]),
        columns: omit(state.columns, board.columnIds),
        cards: omit(state.cards, cardIds),
        boardOrder,
        activeBoardId:
          state.activeBoardId === action.id ? (boardOrder[0] ?? null) : state.activeBoardId,
      };
    }

    case 'board/select':
      return state.boards[action.id] ? { ...state, activeBoardId: action.id } : state;

    case 'column/add': {
      if (!state.boards[action.boardId]) return state;
      const column: Column = {
        id: action.id,
        title: action.title.trim() || 'Untitled',
        cardIds: [],
        wipLimit: null,
      };
      const next = updateBoard(state, action.boardId, (b) => ({
        ...b,
        columnIds: [...b.columnIds, column.id],
      }));
      return { ...next, columns: { ...next.columns, [column.id]: column } };
    }

    case 'column/update': {
      const patch = { ...action.patch };
      if (patch.title !== undefined) {
        patch.title = patch.title.trim();
        if (!patch.title) delete patch.title;
      }
      if (patch.wipLimit !== undefined && patch.wipLimit !== null && patch.wipLimit < 1) {
        patch.wipLimit = null;
      }
      return updateColumn(state, action.id, (c) => ({ ...c, ...patch }));
    }

    case 'column/delete': {
      const column = state.columns[action.id];
      if (!column) return state;
      const next = updateBoard(state, action.boardId, (b) => ({
        ...b,
        columnIds: b.columnIds.filter((id) => id !== action.id),
      }));
      return {
        ...next,
        columns: omit(next.columns, [action.id]),
        cards: omit(next.cards, column.cardIds),
      };
    }

    case 'column/move':
      return updateBoard(state, action.boardId, (b) => {
        const from = b.columnIds.indexOf(action.id);
        if (from === -1) return b;
        return { ...b, columnIds: moveItem(b.columnIds, from, action.toIndex) };
      });

    case 'card/add': {
      const title = action.title.trim();
      if (!title || !state.columns[action.columnId]) return state;
      const card: Card = {
        id: action.id,
        title,
        description: '',
        labelIds: [],
        dueDate: null,
        checklist: [],
        createdAt: action.now,
        updatedAt: action.now,
      };
      const next = updateColumn(state, action.columnId, (c) => ({
        ...c,
        cardIds: [...c.cardIds, card.id],
      }));
      return { ...next, cards: { ...next.cards, [card.id]: card } };
    }

    case 'card/update': {
      const card = state.cards[action.id];
      if (!card) return state;
      const patch = { ...action.patch };
      if (patch.title !== undefined) {
        patch.title = patch.title.trim();
        if (!patch.title) delete patch.title;
      }
      return {
        ...state,
        cards: { ...state.cards, [card.id]: { ...card, ...patch, updatedAt: action.now } },
      };
    }

    case 'card/delete': {
      const columnId = findColumnOfCard(state, action.id);
      const next = columnId
        ? updateColumn(state, columnId, (c) => ({
            ...c,
            cardIds: c.cardIds.filter((id) => id !== action.id),
          }))
        : state;
      return { ...next, cards: omit(next.cards, [action.id]) };
    }

    case 'card/move': {
      const fromColumnId = findColumnOfCard(state, action.id);
      const target = state.columns[action.toColumnId];
      if (!fromColumnId || !target) return state;

      if (fromColumnId === action.toColumnId) {
        const from = target.cardIds.indexOf(action.id);
        if (from === action.toIndex) return state;
        return updateColumn(state, target.id, (c) => ({
          ...c,
          cardIds: moveItem(c.cardIds, from, action.toIndex),
        }));
      }

      const removed = updateColumn(state, fromColumnId, (c) => ({
        ...c,
        cardIds: c.cardIds.filter((id) => id !== action.id),
      }));
      return updateColumn(removed, target.id, (c) => {
        const cardIds = [...c.cardIds];
        cardIds.splice(Math.max(0, Math.min(action.toIndex, cardIds.length)), 0, action.id);
        return { ...c, cardIds };
      });
    }

    case 'checklist/add': {
      const text = action.text.trim();
      if (!text) return state;
      return updateCard(state, action.cardId, action.now, (c) => ({
        ...c,
        checklist: [...c.checklist, { id: action.id, text, done: false }],
      }));
    }

    case 'checklist/toggle':
      return updateCard(state, action.cardId, action.now, (c) => ({
        ...c,
        checklist: c.checklist.map((i) => (i.id === action.id ? { ...i, done: !i.done } : i)),
      }));

    case 'checklist/update': {
      const text = action.text.trim();
      if (!text) return state;
      return updateCard(state, action.cardId, action.now, (c) => ({
        ...c,
        checklist: c.checklist.map((i) => (i.id === action.id ? { ...i, text } : i)),
      }));
    }

    case 'checklist/remove':
      return updateCard(state, action.cardId, action.now, (c) => ({
        ...c,
        checklist: c.checklist.filter((i) => i.id !== action.id),
      }));

    case 'checklist/move':
      return updateCard(state, action.cardId, action.now, (c) => {
        const from = c.checklist.findIndex((i) => i.id === action.id);
        return from === -1 ? c : { ...c, checklist: moveItem(c.checklist, from, action.toIndex) };
      });

    case 'label/add': {
      const name = action.label.name.trim();
      if (!name) return state;
      return updateBoard(state, action.boardId, (b) => ({
        ...b,
        labels: [...b.labels, { ...action.label, name }],
      }));
    }

    case 'label/update':
      return updateBoard(state, action.boardId, (b) => ({
        ...b,
        labels: b.labels.map((l) =>
          l.id === action.id
            ? { ...l, ...action.patch, name: action.patch.name?.trim() || l.name }
            : l,
        ),
      }));

    case 'label/delete': {
      const board = state.boards[action.boardId];
      if (!board) return state;
      const cardIds = new Set(board.columnIds.flatMap((cid) => state.columns[cid]?.cardIds ?? []));
      const cards = { ...state.cards };
      for (const id of cardIds) {
        const card = cards[id];
        if (card?.labelIds.includes(action.id)) {
          cards[id] = { ...card, labelIds: card.labelIds.filter((l) => l !== action.id) };
        }
      }
      const next = updateBoard(state, action.boardId, (b) => ({
        ...b,
        labels: b.labels.filter((l) => l.id !== action.id),
      }));
      return { ...next, cards };
    }

    case 'state/replace':
      return action.state;
  }
}
