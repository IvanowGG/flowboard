import { toDateKey } from '../lib/dates';
import type { AppState, Card, Column, Label } from '../types';

/** A friendly first board that demonstrates every feature. */
export function createSeedState(now: Date = new Date(), makeId: () => string = () => crypto.randomUUID()): AppState {
  const iso = now.toISOString();
  const inDays = (days: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() + days);
    return toDateKey(d);
  };

  const labels: Label[] = [
    { id: makeId(), name: 'Feature', color: 'blue' },
    { id: makeId(), name: 'Bug', color: 'red' },
    { id: makeId(), name: 'Design', color: 'violet' },
    { id: makeId(), name: 'Docs', color: 'green' },
  ];
  const [feature, bug, design, docs] = labels.map((l) => l.id) as [string, string, string, string];

  const cards: Card[] = [];
  const card = (
    title: string,
    description: string,
    labelIds: string[],
    dueDate: string | null,
    checklist: [text: string, done: boolean][] = [],
  ) => {
    const c: Card = {
      id: makeId(),
      title,
      description,
      labelIds,
      dueDate,
      checklist: checklist.map(([text, done]) => ({ id: makeId(), text, done })),
      createdAt: iso,
      updatedAt: iso,
    };
    cards.push(c);
    return c.id;
  };

  const columns: Column[] = [
    {
      id: makeId(),
      title: 'Backlog',
      wipLimit: null,
      cardIds: [
        card('Press ? to see keyboard shortcuts', 'Press `/` to search, `n` to add a card, `t` to toggle the theme.', [docs], null),
        card('Try the search operators', 'Search supports `#bug`, `label:design`, `due:overdue`, `due:today`, `due:week` and `due:none`.', [docs, feature], null),
        card('Export a backup', 'Use the menu to export all boards as JSON, and import them on another device.', [feature], inDays(9)),
      ],
    },
    {
      id: makeId(),
      title: 'In progress',
      wipLimit: 3,
      cardIds: [
        card(
          'Drag me to another column',
          [
            'Cards and columns can be reordered with the **mouse**, **touch** or **keyboard**:',
            '',
            '1. Focus a card',
            '2. Press `Space`',
            '3. Move with the arrow keys',
            '4. Press `Space` again',
            '',
            'Descriptions support [Markdown](https://commonmark.org/help/).',
          ].join('\n'),
          [feature],
          inDays(1),
        ),
        card('Fix the login redirect', 'Users land on a blank page after signing in on Safari.', [bug], inDays(-1)),
      ],
    },
    {
      id: makeId(),
      title: 'Review',
      wipLimit: 2,
      cardIds: [
        card('Polish the empty states', 'Illustrations and copy for empty columns and boards.', [design], inDays(0), [
          ['Empty column copy', true],
          ['Empty board illustration', true],
          ['Dark mode check', false],
        ]),
      ],
    },
    {
      id: makeId(),
      title: 'Done',
      wipLimit: null,
      cardIds: [card('Works offline', 'Everything is stored in your browser. Install it as an app from the address bar.', [feature], null)],
    },
  ];

  const boardId = makeId();
  return {
    version: 1,
    boardOrder: [boardId],
    activeBoardId: boardId,
    boards: {
      [boardId]: { id: boardId, title: 'Welcome to Flowboard', columnIds: columns.map((c) => c.id), labels, createdAt: iso },
    },
    columns: Object.fromEntries(columns.map((c) => [c.id, c])),
    cards: Object.fromEntries(cards.map((c) => [c.id, c])),
  };
}
