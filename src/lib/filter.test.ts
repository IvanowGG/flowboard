import { describe, expect, it } from 'vitest';
import type { Card, Label } from '../types';
import { daysUntil, dueStatus, formatDue, toDateKey } from './dates';
import { isEmptyFilter, matchesCard, parseQuery } from './filter';

const today = new Date(2026, 2, 10, 15, 30); // 10 March 2026, local time

const labels: Label[] = [
  { id: 'l-bug', name: 'Bug', color: 'red' },
  { id: 'l-ui', name: 'Design', color: 'violet' },
];

const makeCard = (patch: Partial<Card>): Card => ({
  id: 'c',
  title: 'Fix login redirect',
  description: 'Safari shows a blank page',
  labelIds: ['l-bug'],
  dueDate: null,
  checklist: [],
  createdAt: '',
  updatedAt: '',
  ...patch,
});

describe('dates', () => {
  it('computes calendar-day differences', () => {
    expect(toDateKey(today)).toBe('2026-03-10');
    expect(daysUntil('2026-03-10', today)).toBe(0);
    expect(daysUntil('2026-03-12', today)).toBe(2);
    expect(daysUntil('2026-03-01', today)).toBe(-9);
  });

  it('classifies due dates', () => {
    expect(dueStatus('2026-03-09', today)).toBe('overdue');
    expect(dueStatus('2026-03-10', today)).toBe('today');
    expect(dueStatus('2026-03-13', today)).toBe('soon');
    expect(dueStatus('2026-03-20', today)).toBe('later');
  });

  it('formats relative labels', () => {
    expect(formatDue('2026-03-10', today)).toBe('Today');
    expect(formatDue('2026-03-11', today)).toBe('Tomorrow');
    expect(formatDue('2026-03-09', today)).toBe('Yesterday');
    expect(formatDue('2026-03-07', today)).toBe('3 days ago');
    expect(formatDue('2026-04-02', today)).toBe('Apr 2');
    expect(formatDue('2027-01-05', today)).toBe('Jan 5, 2027');
  });
});

describe('parseQuery', () => {
  it('splits terms and operators', () => {
    expect(parseQuery('Login  label:bug #Des due:overdue')).toEqual({
      terms: ['login'],
      labels: ['bug', 'des'],
      due: 'overdue',
    });
  });

  it('keeps quoted phrases together', () => {
    expect(parseQuery('"blank page" safari').terms).toEqual(['blank page', 'safari']);
  });

  it('treats unknown operators as text', () => {
    expect(parseQuery('due:someday').terms).toEqual(['due:someday']);
    expect(isEmptyFilter(parseQuery('   '))).toBe(true);
  });
});

describe('matchesCard', () => {
  const match = (query: string, patch: Partial<Card> = {}) =>
    matchesCard(makeCard(patch), labels, parseQuery(query), today);

  it('matches all terms in title or description', () => {
    expect(match('login safari')).toBe(true);
    expect(match('login chrome')).toBe(false);
    expect(match('"blank page"')).toBe(true);
    expect(match('cookies', { checklist: [{ id: 'i', text: 'Clear cookies', done: false }] })).toBe(true);
  });

  it('requires every label (prefix match)', () => {
    expect(match('#bug')).toBe(true);
    expect(match('label:des')).toBe(false);
    expect(match('#bug #des', { labelIds: ['l-bug', 'l-ui'] })).toBe(true);
  });

  it('filters by due date', () => {
    expect(match('due:none')).toBe(true);
    expect(match('due:overdue', { dueDate: '2026-03-01' })).toBe(true);
    expect(match('due:today', { dueDate: '2026-03-10' })).toBe(true);
    expect(match('due:week', { dueDate: '2026-03-17' })).toBe(true);
    expect(match('due:week', { dueDate: '2026-03-18' })).toBe(false);
    expect(match('due:week', { dueDate: '2026-03-09' })).toBe(false);
    expect(match('due:overdue')).toBe(false);
  });
});
