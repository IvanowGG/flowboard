import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { createSeedState } from './state/seed';
import { exportState, STORAGE_KEY } from './state/storage';

const renderApp = () => {
  const user = userEvent.setup();
  const utils = render(<App initialState={createSeedState(new Date())} />);
  return { user, ...utils };
};

const column = (name: string) => screen.getByRole('region', { name });

beforeEach(() => {
  document.documentElement.removeAttribute('data-theme');
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Flowboard app', () => {
  it('renders the welcome board with its columns and cards', () => {
    renderApp();
    expect(screen.getByRole('heading', { name: 'Welcome to Flowboard' })).toBeInTheDocument();
    for (const name of ['Backlog', 'In progress', 'Review', 'Done']) {
      expect(column(name)).toBeInTheDocument();
    }
    expect(within(column('Backlog')).getAllByRole('listitem')).toHaveLength(3);
  });

  it('adds a card with the composer and persists it', async () => {
    const { user } = renderApp();
    const done = column('Done');
    await user.click(within(done).getByRole('button', { name: /add card/i }));
    await user.type(within(done).getByRole('textbox', { name: 'Card title' }), 'Ship v1{Enter}');

    expect(within(done).getByText('Ship v1')).toBeInTheDocument();
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
    expect(Object.values(saved.cards).some((c) => (c as { title: string }).title === 'Ship v1')).toBe(true);
  });

  it('filters cards by text and label operators', async () => {
    const { user } = renderApp();
    const search = screen.getByRole('searchbox', { name: 'Search cards' });

    await user.type(search, 'login');
    expect(screen.getByText('Fix the login redirect')).toBeInTheDocument();
    expect(screen.queryByText('Works offline')).not.toBeInTheDocument();
    expect(within(column('Backlog')).getByText('No matching cards')).toBeInTheDocument();

    await user.clear(search);
    await user.type(search, '#design');
    expect(screen.getByText('Polish the empty states')).toBeInTheDocument();
    expect(screen.queryByText('Fix the login redirect')).not.toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(search).toHaveValue('');
    expect(screen.getByText('Fix the login redirect')).toBeInTheDocument();
  });

  it('edits a card title, description and labels in the dialog', async () => {
    const { user } = renderApp();
    await user.click(screen.getByRole('button', { name: /Works offline/ }));

    const dialog = screen.getByRole('dialog', { name: 'Edit card' });
    const title = within(dialog).getByRole('textbox', { name: 'Title' });
    await user.clear(title);
    await user.type(title, 'Works fully offline');
    await user.click(within(dialog).getByRole('button', { name: /^Bug$/ }));
    await user.click(within(dialog).getByRole('button', { name: 'Done' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    const card = screen.getByRole('button', { name: /Works fully offline/ });
    expect(within(card).getByText('Bug')).toBeInTheDocument();
  });

  it('renders the description as Markdown and switches to editing', async () => {
    const { user } = renderApp();
    await user.click(screen.getByRole('button', { name: /Try the search operators/ }));
    const dialog = screen.getByRole('dialog', { name: 'Edit card' });

    const preview = within(dialog).getByRole('document', { name: 'Description preview' });
    expect(preview.querySelector('code')).toHaveTextContent('#bug');

    await user.click(within(dialog).getByRole('button', { name: 'Edit' }));
    const textarea = within(dialog).getByRole('textbox', { name: 'Description' });
    await user.clear(textarea);
    await user.type(textarea, 'Ship **today**');
    await user.click(within(dialog).getByRole('button', { name: 'Preview' }));

    expect(within(dialog).getByRole('document', { name: 'Description preview' }).querySelector('strong')).toHaveTextContent(
      'today',
    );
  });

  it('manages a checklist and shows progress on the card', async () => {
    const { user } = renderApp();
    await user.click(screen.getByRole('button', { name: /Works offline/ }));
    const dialog = screen.getByRole('dialog', { name: 'Edit card' });
    const input = within(dialog).getByRole('textbox', { name: 'New checklist item' });

    await user.type(input, 'Cache fonts{Enter}');
    await user.type(input, 'Test airplane mode{Enter}');
    await user.click(within(dialog).getByRole('checkbox', { name: 'Cache fonts' }));

    expect(within(dialog).getByRole('progressbar', { name: 'Checklist progress' })).toHaveAttribute('aria-valuenow', '50');
    await user.click(within(dialog).getByRole('button', { name: 'Remove "Test airplane mode"' }));
    expect(within(dialog).getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100');
    await user.click(within(dialog).getByRole('button', { name: 'Done' }));

    const card = screen.getByRole('button', { name: /Works offline/ });
    expect(within(card).getByTitle('Checklist: 1 of 1 done')).toHaveTextContent('1/1');
  });

  it('edits a checklist item inline', async () => {
    const { user } = renderApp();
    await user.click(screen.getByRole('button', { name: /Polish the empty states/ }));
    const dialog = screen.getByRole('dialog', { name: 'Edit card' });
    await user.click(within(dialog).getByRole('button', { name: 'Edit "Dark mode check"' }));
    const edit = within(dialog).getByRole('textbox', { name: 'Edit checklist item' });
    await user.clear(edit);
    await user.type(edit, 'Dark and light check{Enter}');
    expect(within(dialog).getByRole('checkbox', { name: 'Dark and light check' })).not.toBeChecked();

    await user.click(within(dialog).getByRole('button', { name: 'Move "Dark and light check" up' }));
    const labels = within(dialog).getAllByRole('checkbox').map((box) => box.getAttribute('id'));
    expect(labels).toHaveLength(3);
    expect(within(dialog).getAllByRole('listitem')[1]).toHaveTextContent('Dark and light check');
  });

  it('creates a new label from the dialog and applies it', async () => {
    const { user } = renderApp();
    await user.click(screen.getByRole('button', { name: /Export a backup/ }));
    const dialog = screen.getByRole('dialog', { name: 'Edit card' });

    await user.type(within(dialog).getByRole('textbox', { name: 'New label name' }), 'Urgent');
    await user.click(within(dialog).getByRole('radio', { name: 'pink' }));
    await user.click(within(dialog).getByRole('button', { name: /Add label/ }));

    expect(within(dialog).getByRole('button', { name: /Urgent/, pressed: true })).toBeInTheDocument();
  });

  it('moves a card to another column from the dialog', async () => {
    const { user } = renderApp();
    await user.click(screen.getByRole('button', { name: /Export a backup/ }));
    const dialog = screen.getByRole('dialog', { name: 'Edit card' });
    await user.selectOptions(within(dialog).getByRole('combobox', { name: 'Column' }), 'Done');
    await user.click(within(dialog).getByRole('button', { name: 'Done' }));

    expect(within(column('Done')).getByText('Export a backup')).toBeInTheDocument();
    expect(within(column('Backlog')).queryByText('Export a backup')).not.toBeInTheDocument();
  });

  it('deletes a card and restores it with undo', async () => {
    const { user } = renderApp();
    await user.click(screen.getByRole('button', { name: /Works offline/ }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: /^Delete$/ }));
    expect(screen.queryByText('Works offline')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(screen.getByText('Works offline')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Redo' }));
    expect(screen.queryByText('Works offline')).not.toBeInTheDocument();

    await user.keyboard('{Control>}z{/Control}');
    expect(screen.getByText('Works offline')).toBeInTheDocument();
  });

  it('renames a column inline and adds a new column', async () => {
    const { user } = renderApp();
    await user.click(within(column('Review')).getByRole('button', { name: 'Review' }));
    const input = screen.getByRole('textbox', { name: 'Column title' });
    await user.clear(input);
    await user.type(input, 'QA{Enter}');
    expect(column('QA')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Add column/ }));
    await user.type(screen.getByRole('textbox', { name: 'Column title' }), 'Blocked{Enter}');
    expect(column('Blocked')).toBeInTheDocument();
  });

  it('flags a column that exceeds its WIP limit', async () => {
    const { user } = renderApp();
    const backlog = column('Backlog');
    await user.click(within(backlog).getByRole('button', { name: /options/ }));
    await user.type(within(backlog).getByRole('spinbutton', { name: 'WIP limit' }), '2');
    await user.click(within(backlog).getByRole('button', { name: 'Set' }));

    expect(backlog).toHaveClass('column--over');
    expect(within(backlog).getByTitle('WIP limit 2')).toHaveTextContent('3 / 2');
  });

  it('deletes a column after confirmation', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const { user } = renderApp();
    await user.click(within(column('Done')).getByRole('button', { name: /options/ }));
    await user.click(screen.getByRole('menuitem', { name: /Delete column/ }));
    expect(screen.queryByRole('region', { name: 'Done' })).not.toBeInTheDocument();
  });

  it('creates and switches boards', async () => {
    vi.spyOn(window, 'prompt').mockReturnValue('Side project');
    const { user } = renderApp();
    await user.click(screen.getByRole('button', { name: 'New board' }));

    expect(screen.getByRole('heading', { name: 'Side project' })).toBeInTheDocument();
    expect(column('To do')).toBeInTheDocument();

    const select = screen.getByRole('combobox', { name: 'Board' });
    await user.selectOptions(select, 'Welcome to Flowboard');
    expect(column('Backlog')).toBeInTheDocument();
  });

  it('shows an empty state after deleting the last board', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const { user } = renderApp();
    await user.click(screen.getByRole('button', { name: 'Delete board' }));
    expect(screen.getByRole('heading', { name: 'No boards yet' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Create a board/ }));
    expect(screen.getByRole('heading', { name: 'My board' })).toBeInTheDocument();
  });

  it('toggles the theme and remembers it', async () => {
    const { user } = renderApp();
    const toggle = screen.getByRole('button', { name: /Switch to dark theme/ });
    await user.click(toggle);
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem('flowboard:theme')).toBe('dark');
    await user.keyboard('t');
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('supports keyboard shortcuts for search, new card and help', async () => {
    const { user } = renderApp();
    await user.keyboard('/');
    expect(screen.getByRole('searchbox', { name: 'Search cards' })).toHaveFocus();
    await user.keyboard('{Escape}');

    await user.keyboard('n');
    expect(within(column('Backlog')).getByRole('textbox', { name: 'Card title' })).toHaveFocus();
    await user.keyboard('{Escape}');

    await user.keyboard('?');
    expect(screen.getByRole('dialog', { name: 'Keyboard shortcuts' })).toBeInTheDocument();
  });

  it('imports a valid backup and rejects an invalid file', async () => {
    const { user } = renderApp();
    const input = screen.getByTestId('import-input') as HTMLInputElement;

    await user.upload(input, new File(['nope'], 'bad.json', { type: 'application/json' }));
    expect(await screen.findByText(/Import failed: File is not valid JSON/)).toBeInTheDocument();

    const backup = createSeedState();
    const boardId = backup.boardOrder[0]!;
    backup.boards[boardId]!.title = 'Imported board';
    await user.upload(input, new File([exportState(backup)], 'backup.json', { type: 'application/json' }));
    expect(await screen.findByRole('heading', { name: 'Imported board' })).toBeInTheDocument();
    expect(screen.getByText(/Imported 1 board/)).toBeInTheDocument();
  });

  it('exports the boards as a JSON download', async () => {
    const createObjectURL = vi.fn(() => 'blob:flowboard');
    const revokeObjectURL = vi.fn();
    Object.assign(URL, { createObjectURL, revokeObjectURL });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    const { user } = renderApp();
    await user.click(screen.getByRole('button', { name: 'Export JSON' }));

    expect(createObjectURL).toHaveBeenCalledOnce();
    expect(click).toHaveBeenCalledOnce();
    expect(screen.getByText('Exported all boards as JSON')).toBeInTheDocument();
  });

  it('hides the toast after a few seconds', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      Object.assign(URL, { createObjectURL: () => 'blob:x', revokeObjectURL: () => {} });
      vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      render(<App initialState={createSeedState()} />);
      await user.click(screen.getByRole('button', { name: 'Export JSON' }));
      expect(screen.getByText('Exported all boards as JSON')).toBeInTheDocument();
      act(() => {
        vi.advanceTimersByTime(4100);
      });
      expect(screen.queryByText('Exported all boards as JSON')).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });
});
