import { describe, expect, it } from 'vitest';
import { historyReducer, HISTORY_LIMIT, initHistory } from './history';
import { emptyState } from './reducer';
import { createSeedState } from './seed';
import { exportState, importState, loadState, saveState, STORAGE_KEY } from './storage';

describe('storage', () => {
  it('round-trips state through localStorage', () => {
    const state = createSeedState(new Date('2026-05-01T10:00:00'));
    expect(saveState(state)).toBe(true);
    expect(loadState()).toEqual(state);
  });

  it('returns null for missing, corrupt or invalid data', () => {
    expect(loadState()).toBeNull();
    localStorage.setItem(STORAGE_KEY, '{not json');
    expect(loadState()).toBeNull();
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 2 }));
    expect(loadState()).toBeNull();
  });

  it('exports JSON that imports back identically', () => {
    const state = createSeedState();
    const result = importState(exportState(state));
    expect(result).toEqual({ ok: true, state });
  });

  it('rejects imports with broken references', () => {
    const state = createSeedState();
    const boardId = state.boardOrder[0]!;
    const broken = {
      ...state,
      boards: { [boardId]: { ...state.boards[boardId]!, columnIds: ['ghost'] } },
    };
    const result = importState(JSON.stringify(broken));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/missing column ghost/);
  });

  it('rejects non-JSON imports with a readable message', () => {
    expect(importState('hello')).toEqual({ ok: false, error: 'File is not valid JSON' });
  });

  it('fills defaults for optional fields in older exports', () => {
    const result = importState(
      JSON.stringify({
        version: 1,
        boardOrder: ['b'],
        activeBoardId: 'b',
        boards: { b: { id: 'b', title: 'B', columnIds: ['c'], createdAt: 'x' } },
        columns: { c: { id: 'c', title: 'C', cardIds: ['k'] } },
        cards: { k: { id: 'k', title: 'K', createdAt: 'x', updatedAt: 'x' } },
      }),
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.state.cards.k).toMatchObject({ description: '', labelIds: [], dueDate: null, checklist: [] });
      expect(result.state.columns.c?.wipLimit).toBeNull();
      expect(result.state.boards.b?.labels).toEqual([]);
    }
  });
});

describe('seed', () => {
  it('creates a valid welcome board', () => {
    const state = createSeedState();
    expect(importState(exportState(state)).ok).toBe(true);
    expect(state.boards[state.activeBoardId!]?.columnIds).toHaveLength(4);
  });
});

describe('history', () => {
  const add = (id: string) => ({ type: 'board/add' as const, id, title: id, now: 'now' });

  it('undoes and redoes changes', () => {
    let h = initHistory(emptyState());
    h = historyReducer(h, add('a'));
    h = historyReducer(h, add('b'));
    h = historyReducer(h, { type: 'history/undo' });
    expect(h.present.boardOrder).toEqual(['a']);
    h = historyReducer(h, { type: 'history/redo' });
    expect(h.present.boardOrder).toEqual(['a', 'b']);
  });

  it('clears redo after a new change and ignores no-op actions', () => {
    let h = initHistory(emptyState());
    h = historyReducer(h, add('a'));
    h = historyReducer(h, { type: 'history/undo' });
    h = historyReducer(h, add('c'));
    expect(h.future).toEqual([]);
    const same = historyReducer(h, { type: 'board/rename', id: 'missing', title: 'x' });
    expect(same).toBe(h);
  });

  it('does not record board selection and caps the history length', () => {
    let h = initHistory(emptyState());
    for (let i = 0; i < HISTORY_LIMIT + 10; i++) h = historyReducer(h, add(`b${i}`));
    expect(h.past).toHaveLength(HISTORY_LIMIT);
    const before = h.past.length;
    h = historyReducer(h, { type: 'board/select', id: 'b0' });
    expect(h.past).toHaveLength(before);
    expect(h.present.activeBoardId).toBe('b0');
  });
});
