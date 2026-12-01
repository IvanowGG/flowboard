export type Id = string;

export const LABEL_COLORS = [
  'red',
  'orange',
  'amber',
  'green',
  'teal',
  'blue',
  'violet',
  'pink',
  'slate',
] as const;

export type LabelColor = (typeof LABEL_COLORS)[number];

export interface Label {
  id: Id;
  name: string;
  color: LabelColor;
}

export interface Card {
  id: Id;
  title: string;
  description: string;
  labelIds: Id[];
  /** Calendar date in YYYY-MM-DD format, or null. */
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Column {
  id: Id;
  title: string;
  cardIds: Id[];
  /** Optional work-in-progress limit; the column is highlighted when exceeded. */
  wipLimit: number | null;
}

export interface Board {
  id: Id;
  title: string;
  columnIds: Id[];
  labels: Label[];
  createdAt: string;
}

/** The whole persisted application state (normalised). */
export interface AppState {
  version: 1;
  boardOrder: Id[];
  activeBoardId: Id | null;
  boards: Record<Id, Board>;
  columns: Record<Id, Column>;
  cards: Record<Id, Card>;
}
