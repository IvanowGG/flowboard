import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BoardView } from './components/BoardView';
import { CardDialog } from './components/CardDialog';
import { Header } from './components/Header';
import { Icon } from './components/Icon';
import { ShortcutsDialog } from './components/ShortcutsDialog';
import { useShortcuts } from './hooks/useShortcuts';
import { useTheme } from './hooks/useTheme';
import { parseQuery } from './lib/filter';
import { BoardProvider, useStore } from './state/store';
import type { AppState } from './types';

interface Toast {
  id: number;
  message: string;
  tone: 'info' | 'error';
}

function Shell() {
  const { state, actions } = useStore();
  const { resolved, toggle } = useTheme();
  // `?q=` pre-fills the search so filtered views can be bookmarked.
  const [query, setQuery] = useState(() => new URLSearchParams(window.location.search).get('q') ?? '');
  const [openCardId, setOpenCardId] = useState<string | null>(null);
  const [composerColumnId, setComposerColumnId] = useState<string | null>(null);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const board = state.activeBoardId ? state.boards[state.activeBoardId] : undefined;
  const filter = useMemo(() => parseQuery(query), [query]);

  const notify = useCallback((message: string, tone: Toast['tone'] = 'info') => {
    setToast({ id: Date.now(), message, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useShortcuts([
    { key: '/', handler: () => searchRef.current?.focus() },
    { key: '?', handler: () => setShowShortcuts(true) },
    { key: 't', handler: toggle },
    {
      key: 'n',
      handler: () => {
        const first = board?.columnIds[0];
        if (first) setComposerColumnId(first);
      },
    },
    { key: 'z', ctrl: true, shift: false, handler: actions.undo },
    { key: 'z', ctrl: true, shift: true, handler: actions.redo },
    { key: 'y', ctrl: true, handler: actions.redo },
  ]);

  return (
    <div className="app">
      <a className="skip-link" href="#board">
        Skip to board
      </a>
      <Header
        board={board}
        query={query}
        onQueryChange={setQuery}
        searchRef={searchRef}
        theme={resolved}
        onToggleTheme={toggle}
        onShowShortcuts={() => setShowShortcuts(true)}
        onNotify={notify}
      />

      <main id="board" className="app__main">
        {board ? (
          <BoardView
            key={board.id}
            board={board}
            filter={filter}
            composerColumnId={composerColumnId}
            onComposerChange={setComposerColumnId}
            onOpenCard={setOpenCardId}
          />
        ) : (
          <div className="empty">
            <Icon name="board" size={40} />
            <h2>No boards yet</h2>
            <p>Create a board to start organising your work.</p>
            <button
              type="button"
              className="button button--primary"
              onClick={() => {
                const id = actions.addBoard('My board');
                for (const title of ['To do', 'In progress', 'Done']) actions.addColumn(id, title);
              }}
            >
              <Icon name="plus" size={16} /> Create a board
            </button>
          </div>
        )}
      </main>

      {board && openCardId && state.cards[openCardId] && (
        <CardDialog key={openCardId} board={board} cardId={openCardId} onClose={() => setOpenCardId(null)} />
      )}
      {showShortcuts && <ShortcutsDialog onClose={() => setShowShortcuts(false)} />}

      <div className="toast-region" role="status" aria-live="polite">
        {toast && (
          <div key={toast.id} className={`toast toast--${toast.tone}`}>
            {toast.message}
          </div>
        )}
      </div>
    </div>
  );
}

export default function App({ initialState }: { initialState?: AppState }) {
  return (
    <BoardProvider initialState={initialState}>
      <Shell />
    </BoardProvider>
  );
}
