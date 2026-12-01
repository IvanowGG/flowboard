import type { Card, Label } from '../types';
import { daysUntil, dueStatus } from './dates';

export interface CardFilter {
  /** Free-text terms matched against title and description. */
  terms: string[];
  /** Label names (lower-case) that a card must all have. */
  labels: string[];
  due: 'overdue' | 'today' | 'week' | 'none' | null;
}

/**
 * Parses a search query. Supports plain words plus the operators
 * `label:<name>` (or `#name`) and `due:overdue|today|week|none` (week = due in the next 7 days).
 * Quoted phrases ("like this") are matched as a single term.
 */
export function parseQuery(query: string): CardFilter {
  const filter: CardFilter = { terms: [], labels: [], due: null };
  const tokens = query.match(/(\w+:)?"[^"]*"|\S+/g) ?? [];
  for (const raw of tokens) {
    const token = raw.replace(/"/g, '');
    const lower = token.toLowerCase();
    if (lower.startsWith('label:') && lower.length > 6) {
      filter.labels.push(lower.slice(6));
    } else if (lower.startsWith('#') && lower.length > 1) {
      filter.labels.push(lower.slice(1));
    } else if (/^due:(overdue|today|week|none)$/.test(lower)) {
      filter.due = lower.slice(4) as CardFilter['due'];
    } else if (lower) {
      filter.terms.push(lower);
    }
  }
  return filter;
}

export const isEmptyFilter = (f: CardFilter) =>
  f.terms.length === 0 && f.labels.length === 0 && f.due === null;

export function matchesCard(
  card: Card,
  labels: readonly Label[],
  filter: CardFilter,
  today: Date = new Date(),
): boolean {
  const haystack = [card.title, card.description, ...card.checklist.map((item) => item.text)]
    .join('\n')
    .toLowerCase();
  if (!filter.terms.every((term) => haystack.includes(term))) return false;

  if (filter.labels.length > 0) {
    const cardLabels = labels
      .filter((label) => card.labelIds.includes(label.id))
      .map((label) => label.name.toLowerCase());
    if (!filter.labels.every((wanted) => cardLabels.some((name) => name.startsWith(wanted)))) {
      return false;
    }
  }

  switch (filter.due) {
    case null:
      return true;
    case 'none':
      return card.dueDate === null;
    case 'overdue':
      return card.dueDate !== null && dueStatus(card.dueDate, today) === 'overdue';
    case 'today':
      return card.dueDate !== null && dueStatus(card.dueDate, today) === 'today';
    case 'week': {
      if (card.dueDate === null) return false;
      const days = daysUntil(card.dueDate, today);
      return days >= 0 && days <= 7;
    }
  }
}
