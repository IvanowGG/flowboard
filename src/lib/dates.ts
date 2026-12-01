export type DueStatus = 'overdue' | 'today' | 'soon' | 'later';

/** Formats a Date as a local calendar date (YYYY-MM-DD). */
export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Whole days from `today` to `dueDate` (negative when overdue). */
export function daysUntil(dueDate: string, today: Date = new Date()): number {
  const [y, m, d] = dueDate.split('-').map(Number);
  const due = Date.UTC(y ?? 0, (m ?? 1) - 1, d ?? 1);
  const now = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((due - now) / 86_400_000);
}

export function dueStatus(dueDate: string, today: Date = new Date()): DueStatus {
  const days = daysUntil(dueDate, today);
  if (days < 0) return 'overdue';
  if (days === 0) return 'today';
  if (days <= 3) return 'soon';
  return 'later';
}

/** Short human label, e.g. "Today", "Tomorrow", "2 days ago", "Mar 4". */
export function formatDue(dueDate: string, today: Date = new Date()): string {
  const days = daysUntil(dueDate, today);
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days === -1) return 'Yesterday';
  if (days < 0 && days > -7) return `${-days} days ago`;
  const [y, m, d] = dueDate.split('-').map(Number);
  const date = new Date(y ?? 0, (m ?? 1) - 1, d ?? 1);
  const sameYear = date.getFullYear() === today.getFullYear();
  return date.toLocaleDateString('en', {
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
}
