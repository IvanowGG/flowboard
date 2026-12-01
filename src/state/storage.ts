import { z } from 'zod';
import { LABEL_COLORS, type AppState } from '../types';

export const STORAGE_KEY = 'flowboard:state';

const id = z.string().min(1).max(100);

const labelSchema = z.object({
  id,
  name: z.string().min(1).max(50),
  color: z.enum(LABEL_COLORS),
});

const cardSchema = z.object({
  id,
  title: z.string().min(1).max(500),
  description: z.string().max(20_000).default(''),
  labelIds: z.array(id).default([]),
  dueDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .default(null),
  checklist: z
    .array(z.object({ id, text: z.string().min(1).max(500), done: z.boolean() }))
    .max(200)
    .default([]),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const columnSchema = z.object({
  id,
  title: z.string().min(1).max(200),
  cardIds: z.array(id),
  wipLimit: z.number().int().positive().nullable().default(null),
});

const boardSchema = z.object({
  id,
  title: z.string().min(1).max(200),
  columnIds: z.array(id),
  labels: z.array(labelSchema).default([]),
  createdAt: z.string(),
});

export const appStateSchema = z
  .object({
    version: z.literal(1),
    boardOrder: z.array(id),
    activeBoardId: id.nullable(),
    boards: z.record(id, boardSchema),
    columns: z.record(id, columnSchema),
    cards: z.record(id, cardSchema),
  })
  .superRefine((state, ctx) => {
    // Referential integrity: every id that is referenced must exist.
    for (const boardId of state.boardOrder) {
      if (!state.boards[boardId]) ctx.addIssue({ code: 'custom', message: `Unknown board ${boardId}` });
    }
    if (state.activeBoardId && !state.boards[state.activeBoardId]) {
      ctx.addIssue({ code: 'custom', message: 'activeBoardId does not exist' });
    }
    for (const board of Object.values(state.boards)) {
      for (const columnId of board.columnIds) {
        if (!state.columns[columnId]) {
          ctx.addIssue({ code: 'custom', message: `Board ${board.id} references missing column ${columnId}` });
        }
      }
    }
    for (const column of Object.values(state.columns)) {
      for (const cardId of column.cardIds) {
        if (!state.cards[cardId]) {
          ctx.addIssue({ code: 'custom', message: `Column ${column.id} references missing card ${cardId}` });
        }
      }
    }
  });

export type ParseResult = { ok: true; state: AppState } | { ok: false; error: string };

/** Validates untrusted JSON (from localStorage or an imported file). */
export function parseState(raw: unknown): ParseResult {
  const result = appStateSchema.safeParse(raw);
  if (result.success) return { ok: true, state: result.data };
  const first = result.error.issues[0];
  const where = first?.path.length ? ` at ${first.path.join('.')}` : '';
  return { ok: false, error: `${first?.message ?? 'Invalid data'}${where}` };
}

export function loadState(storage: Storage = localStorage): AppState | null {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = parseState(JSON.parse(raw));
    return parsed.ok ? parsed.state : null;
  } catch {
    return null;
  }
}

export function saveState(state: AppState, storage: Storage = localStorage): boolean {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    // Quota exceeded or storage disabled (private mode): keep working in memory.
    return false;
  }
}

/** Serialises the state for download as a pretty-printed JSON backup. */
export function exportState(state: AppState): string {
  return JSON.stringify({ ...state }, null, 2);
}

export function importState(json: string): ParseResult {
  try {
    return parseState(JSON.parse(json));
  } catch {
    return { ok: false, error: 'File is not valid JSON' };
  }
}
