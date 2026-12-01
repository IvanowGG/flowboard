import { useRef, type RefObject } from 'react';
import { exportState, importState } from '../state/storage';
import { useStore } from '../state/store';
import type { Board } from '../types';
import { Icon } from './Icon';
import { InlineEdit } from './InlineEdit';

interface HeaderProps {
  board: Board | undefined;
  query: string;
  onQueryChange: (query: string) => void;
  searchRef: RefObject<HTMLInputElement | null>;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onShowShortcuts: () => void;
  onNotify: (message: string, tone?: 'info' | 'error') => void;
}

export function Header({
  board,
  query,
  onQueryChange,
  searchRef,
  theme,
  onToggleTheme,
  onShowShortcuts,
  onNotify,
}: HeaderProps) {
  const { state, actions, canUndo, canRedo } = useStore();
  const fileRef = useRef<HTMLInputElement>(null);

  const download = () => {
    const blob = new Blob([exportState(state)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `flowboard-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    onNotify('Exported all boards as JSON');
  };

  const upload = async (file: File | undefined) => {
    if (!file) return;
    const result = importState(await file.text());
    if (!result.ok) {
      onNotify(`Import failed: ${result.error}`, 'error');
      return;
    }
    actions.replaceState(result.state);
    const count = result.state.boardOrder.length;
    onNotify(`Imported ${count} board${count === 1 ? '' : 's'}. Ctrl+Z to undo.`);
  };

  const newBoard = () => {
    const title = window.prompt('Name of the new board', 'New board');
    if (title === null) return;
    const id = actions.addBoard(title);
    for (const column of ['To do', 'In progress', 'Done']) actions.addColumn(id, column);
  };

  return (
    <header className="topbar">
      <div className="topbar__brand">
        <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width={28} height={28} />
        <span className="topbar__name">Flowboard</span>
      </div>

      <div className="topbar__board">
        <label className="sr-only" htmlFor="board-select">
          Board
        </label>
        <div className="select">
          <select
            id="board-select"
            value={state.activeBoardId ?? ''}
            onChange={(event) => actions.selectBoard(event.target.value)}
          >
            {state.boardOrder.map((id) => (
              <option key={id} value={id}>
                {state.boards[id]?.title}
              </option>
            ))}
          </select>
          <Icon name="chevron" size={16} className="select__icon" />
        </div>
        <button type="button" className="icon-button" onClick={newBoard} aria-label="New board" title="New board">
          <Icon name="plus" />
        </button>
      </div>

      <div className="search">
        <Icon name="search" size={16} className="search__icon" />
        <input
          ref={searchRef}
          type="search"
          className="search__input"
          placeholder="Search cards…  #label  due:overdue"
          aria-label="Search cards"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              onQueryChange('');
              event.currentTarget.blur();
            }
          }}
        />
        <kbd className="search__kbd" aria-hidden="true">
          /
        </kbd>
      </div>

      <nav className="topbar__actions" aria-label="Board actions">
        <button type="button" className="icon-button" onClick={actions.undo} disabled={!canUndo} aria-label="Undo" title="Undo (Ctrl+Z)">
          <Icon name="undo" />
        </button>
        <button type="button" className="icon-button" onClick={actions.redo} disabled={!canRedo} aria-label="Redo" title="Redo (Ctrl+Shift+Z)">
          <Icon name="redo" />
        </button>
        <span className="topbar__divider" aria-hidden="true" />
        <button type="button" className="icon-button" onClick={download} aria-label="Export JSON" title="Export all boards (JSON)">
          <Icon name="download" />
        </button>
        <button type="button" className="icon-button" onClick={() => fileRef.current?.click()} aria-label="Import JSON" title="Import boards (JSON)">
          <Icon name="upload" />
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          data-testid="import-input"
          onChange={(event) => {
            void upload(event.target.files?.[0]);
            event.target.value = '';
          }}
        />
        <button type="button" className="icon-button" onClick={onShowShortcuts} aria-label="Keyboard shortcuts" title="Keyboard shortcuts (?)">
          <Icon name="keyboard" />
        </button>
        <button
          type="button"
          className="icon-button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          title="Toggle theme (t)"
        >
          <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
        </button>
      </nav>

      {board && (
        <div className="topbar__title">
          <InlineEdit as="h1" value={board.title} label="Board title" className="board-title" onSave={(title) => actions.renameBoard(board.id, title)} />
          <button
            type="button"
            className="icon-button icon-button--subtle"
            aria-label="Delete board"
            title="Delete board"
            onClick={() => {
              if (window.confirm(`Delete board "${board.title}" with all its cards? You can undo with Ctrl+Z.`)) {
                actions.deleteBoard(board.id);
              }
            }}
          >
            <Icon name="trash" size={16} />
          </button>
        </div>
      )}
    </header>
  );
}
