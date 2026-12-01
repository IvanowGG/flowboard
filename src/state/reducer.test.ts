import { describe, expect, it } from 'vitest';
import type { AppState } from '../types';
import { emptyState, findColumnOfCard, moveItem, reducer, type Action } from './reducer';

const NOW = '2026-01-01T00:00:00.000Z';

const run = (actions: Action[], start: AppState = emptyState()) => actions.reduce(reducer, start);

/** Board "b" with columns "todo" (cards c1, c2, c3) and "done" (card c4). */
function fixture(): AppState {
  return run([
    { type: 'board/add', id: 'b', title: 'Board', now: NOW },
    { type: 'column/add', boardId: 'b', id: 'todo', title: 'To do' },
    { type: 'column/add', boardId: 'b', id: 'done', title: 'Done' },
    { type: 'card/add', columnId: 'todo', id: 'c1', title: 'One', now: NOW },
    { type: 'card/add', columnId: 'todo', id: 'c2', title: 'Two', now: NOW },
    { type: 'card/add', columnId: 'todo', id: 'c3', title: 'Three', now: NOW },
    { type: 'card/add', columnId: 'done', id: 'c4', title: 'Four', now: NOW },
  ]);
}

describe('moveItem', () => {
  it('moves forwards and backwards and clamps the index', () => {
    expect(moveItem(['a', 'b', 'c'], 0, 2)).toEqual(['b', 'c', 'a']);
    expect(moveItem(['a', 'b', 'c'], 2, 0)).toEqual(['c', 'a', 'b']);
    expect(moveItem(['a', 'b', 'c'], 0, 99)).toEqual(['b', 'c', 'a']);
  });
});

describe('boards', () => {
  it('adds a board and makes it active', () => {
    const state = run([{ type: 'board/add', id: 'b1', title: '  Roadmap ', now: NOW }]);
    expect(state.boards.b1).toMatchObject({ title: 'Roadmap', columnIds: [], labels: [] });
    expect(state.boardOrder).toEqual(['b1']);
    expect(state.activeBoardId).toBe('b1');
  });

  it('ignores blank renames', () => {
    const state = run([{ type: 'board/rename', id: 'b', title: '   ' }], fixture());
    expect(state.boards.b?.title).toBe('Board');
    expect(run([{ type: 'board/rename', id: 'b', title: 'New' }], fixture()).boards.b?.title).toBe('New');
  });

  it('deletes a board with all its columns and cards and selects the next board', () => {
    const start = run([{ type: 'board/add', id: 'other', title: 'Other', now: NOW }], fixture());
    const state = run([{ type: 'board/select', id: 'b' }, { type: 'board/delete', id: 'b' }], start);
    expect(state.boards.b).toBeUndefined();
    expect(Object.keys(state.columns)).toEqual([]);
    expect(Object.keys(state.cards)).toEqual([]);
    expect(state.activeBoardId).toBe('other');
  });

  it('ignores selecting a missing board', () => {
    const start = fixture();
    expect(reducer(start, { type: 'board/select', id: 'nope' })).toBe(start);
  });
});

describe('columns', () => {
  it('updates title and WIP limit, normalising invalid limits to null', () => {
    let state = run([{ type: 'column/update', id: 'todo', patch: { title: 'Next', wipLimit: 3 } }], fixture());
    expect(state.columns.todo).toMatchObject({ title: 'Next', wipLimit: 3 });
    state = reducer(state, { type: 'column/update', id: 'todo', patch: { wipLimit: 0 } });
    expect(state.columns.todo?.wipLimit).toBeNull();
  });

  it('reorders columns', () => {
    const state = reducer(fixture(), { type: 'column/move', boardId: 'b', id: 'done', toIndex: 0 });
    expect(state.boards.b?.columnIds).toEqual(['done', 'todo']);
  });

  it('deletes a column and its cards', () => {
    const state = reducer(fixture(), { type: 'column/delete', boardId: 'b', id: 'todo' });
    expect(state.boards.b?.columnIds).toEqual(['done']);
    expect(Object.keys(state.cards)).toEqual(['c4']);
  });
});

describe('cards', () => {
  it('rejects blank titles', () => {
    const start = fixture();
    expect(reducer(start, { type: 'card/add', columnId: 'todo', id: 'x', title: '  ', now: NOW })).toBe(start);
  });

  it('updates fields and bumps updatedAt', () => {
    const state = reducer(fixture(), {
      type: 'card/update',
      id: 'c1',
      patch: { description: 'Details', dueDate: '2026-02-01', labelIds: ['l1'] },
      now: '2026-01-02T00:00:00.000Z',
    });
    expect(state.cards.c1).toMatchObject({
      title: 'One',
      description: 'Details',
      dueDate: '2026-02-01',
      labelIds: ['l1'],
      updatedAt: '2026-01-02T00:00:00.000Z',
    });
  });

  it('reorders within a column', () => {
    const state = reducer(fixture(), { type: 'card/move', id: 'c1', toColumnId: 'todo', toIndex: 2 });
    expect(state.columns.todo?.cardIds).toEqual(['c2', 'c3', 'c1']);
  });

  it('moves across columns at a specific index', () => {
    const state = reducer(fixture(), { type: 'card/move', id: 'c2', toColumnId: 'done', toIndex: 0 });
    expect(state.columns.todo?.cardIds).toEqual(['c1', 'c3']);
    expect(state.columns.done?.cardIds).toEqual(['c2', 'c4']);
    expect(findColumnOfCard(state, 'c2')).toBe('done');
  });

  it('deletes a card from its column', () => {
    const state = reducer(fixture(), { type: 'card/delete', id: 'c2' });
    expect(state.cards.c2).toBeUndefined();
    expect(state.columns.todo?.cardIds).toEqual(['c1', 'c3']);
  });
});

describe('checklists', () => {
  const later = '2026-01-05T00:00:00.000Z';

  it('adds, toggles, renames, reorders and removes items', () => {
    let state = run(
      [
        { type: 'checklist/add', cardId: 'c1', id: 'i1', text: ' Write tests ', now: later },
        { type: 'checklist/add', cardId: 'c1', id: 'i2', text: 'Ship', now: later },
        { type: 'checklist/add', cardId: 'c1', id: 'blank', text: '   ', now: later },
        { type: 'checklist/toggle', cardId: 'c1', id: 'i1', now: later },
        { type: 'checklist/update', cardId: 'c1', id: 'i2', text: 'Ship it', now: later },
      ],
      fixture(),
    );
    expect(state.cards.c1?.checklist).toEqual([
      { id: 'i1', text: 'Write tests', done: true },
      { id: 'i2', text: 'Ship it', done: false },
    ]);
    expect(state.cards.c1?.updatedAt).toBe(later);

    state = reducer(state, { type: 'checklist/move', cardId: 'c1', id: 'i2', toIndex: 0, now: later });
    expect(state.cards.c1?.checklist.map((i) => i.id)).toEqual(['i2', 'i1']);

    state = reducer(state, { type: 'checklist/remove', cardId: 'c1', id: 'i1', now: later });
    expect(state.cards.c1?.checklist.map((i) => i.id)).toEqual(['i2']);
  });

  it('ignores blank renames and unknown cards', () => {
    const start = run([{ type: 'checklist/add', cardId: 'c1', id: 'i1', text: 'A', now: NOW }], fixture());
    expect(reducer(start, { type: 'checklist/update', cardId: 'c1', id: 'i1', text: ' ', now: NOW })).toBe(start);
    expect(reducer(start, { type: 'checklist/toggle', cardId: 'nope', id: 'i1', now: NOW })).toBe(start);
  });
});

describe('labels', () => {
  it('adds, renames and deletes labels, removing them from cards', () => {
    let state = run(
      [
        { type: 'label/add', boardId: 'b', label: { id: 'l1', name: 'Bug', color: 'red' } },
        { type: 'card/update', id: 'c1', patch: { labelIds: ['l1'] }, now: NOW },
        { type: 'label/update', boardId: 'b', id: 'l1', patch: { name: 'Defect', color: 'orange' } },
      ],
      fixture(),
    );
    expect(state.boards.b?.labels).toEqual([{ id: 'l1', name: 'Defect', color: 'orange' }]);

    state = reducer(state, { type: 'label/delete', boardId: 'b', id: 'l1' });
    expect(state.boards.b?.labels).toEqual([]);
    expect(state.cards.c1?.labelIds).toEqual([]);
  });

  it('ignores labels without a name', () => {
    const start = fixture();
    const state = reducer(start, { type: 'label/add', boardId: 'b', label: { id: 'x', name: ' ', color: 'red' } });
    expect(state).toBe(start);
  });
});
