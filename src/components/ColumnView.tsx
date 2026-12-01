import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useStore } from '../state/store';
import type { Card, Column, Label } from '../types';
import { CardItem } from './CardItem';
import { Icon } from './Icon';
import { InlineEdit } from './InlineEdit';

interface ColumnViewProps {
  boardId: string;
  column: Column;
  cards: Card[];
  /** Total cards in the column, ignoring the active search filter. */
  totalCount: number;
  labels: readonly Label[];
  filtering: boolean;
  composerOpen: boolean;
  onComposerChange: (open: boolean) => void;
  onOpenCard: (id: string) => void;
}

export function ColumnView({
  boardId,
  column,
  cards,
  totalCount,
  labels,
  filtering,
  composerOpen,
  onComposerChange,
  onOpenCard,
}: ColumnViewProps) {
  const { actions } = useStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: column.id, data: { type: 'column' } });

  const overLimit = column.wipLimit !== null && totalCount > column.wipLimit;

  return (
    <section
      ref={setNodeRef}
      className={`column ${isDragging ? 'column--placeholder' : ''} ${overLimit ? 'column--over' : ''}`}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      aria-label={column.title}
    >
      <header className="column__header">
        <button
          type="button"
          ref={setActivatorNodeRef}
          className="column__grip"
          aria-label={`Move column ${column.title}`}
          {...attributes}
          {...listeners}
        >
          <span aria-hidden="true">⠿</span>
        </button>
        <InlineEdit
          value={column.title}
          label="Column title"
          className="column__title"
          onSave={(title) => actions.updateColumn(column.id, { title })}
        />
        <span
          className={`column__count ${overLimit ? 'column__count--over' : ''}`}
          title={column.wipLimit ? `WIP limit ${column.wipLimit}` : undefined}
        >
          {filtering && cards.length !== totalCount ? `${cards.length}/` : ''}
          {totalCount}
          {column.wipLimit !== null && <span className="column__limit"> / {column.wipLimit}</span>}
        </span>
        <div className="menu">
          <button
            type="button"
            className="icon-button"
            aria-label={`Column ${column.title} options`}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <Icon name="more" />
          </button>
          {menuOpen && (
            <ColumnMenu
              column={column}
              onClose={() => setMenuOpen(false)}
              onSetLimit={(limit) => actions.updateColumn(column.id, { wipLimit: limit })}
              onDelete={() => {
                const message =
                  totalCount > 0
                    ? `Delete "${column.title}" and its ${totalCount} card(s)? You can undo with Ctrl+Z.`
                    : `Delete "${column.title}"?`;
                if (window.confirm(message)) actions.deleteColumn(boardId, column.id);
              }}
            />
          )}
        </div>
      </header>

      <SortableContext items={cards.map((c) => c.id)} strategy={verticalListSortingStrategy}>
        <ol className="column__cards" aria-label={`Cards in ${column.title}`}>
          {cards.map((card) => (
            <CardItem
              key={card.id}
              card={card}
              columnId={column.id}
              labels={labels}
              onOpen={onOpenCard}
              dragDisabled={filtering}
            />
          ))}
          {cards.length === 0 && (
            <li className="column__empty">{filtering && totalCount > 0 ? 'No matching cards' : 'Drop cards here'}</li>
          )}
        </ol>
      </SortableContext>

      {composerOpen ? (
        <CardComposer
          onAdd={(title) => actions.addCard(column.id, title)}
          onClose={() => onComposerChange(false)}
        />
      ) : (
        <button type="button" className="column__add" onClick={() => onComposerChange(true)}>
          <Icon name="plus" size={16} /> Add card
        </button>
      )}
    </section>
  );
}

function ColumnMenu({
  column,
  onClose,
  onSetLimit,
  onDelete,
}: {
  column: Column;
  onClose: () => void;
  onSetLimit: (limit: number | null) => void;
  onDelete: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [limit, setLimit] = useState(column.wipLimit?.toString() ?? '');

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (ref.current && !ref.current.parentElement?.contains(event.target as Node)) onClose();
    };
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const value = Number.parseInt(limit, 10);
    onSetLimit(Number.isFinite(value) && value > 0 ? value : null);
    onClose();
  };

  return (
    <div ref={ref} className="menu__popover" role="menu">
      <form onSubmit={submit} className="menu__form">
        <label htmlFor={`wip-${column.id}`}>WIP limit</label>
        <div className="menu__row">
          <input
            id={`wip-${column.id}`}
            type="number"
            min={1}
            inputMode="numeric"
            placeholder="None"
            value={limit}
            onChange={(event) => setLimit(event.target.value)}
          />
          <button type="submit" className="button button--small">
            Set
          </button>
        </div>
      </form>
      <button type="button" role="menuitem" className="menu__item menu__item--danger" onClick={onDelete}>
        <Icon name="trash" size={16} /> Delete column
      </button>
    </div>
  );
}

function CardComposer({ onAdd, onClose }: { onAdd: (title: string) => void; onClose: () => void }) {
  const [title, setTitle] = useState('');

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return;
    onAdd(title);
    setTitle('');
  };

  return (
    <form className="composer" onSubmit={submit}>
      <textarea
        autoFocus
        className="composer__input"
        aria-label="Card title"
        placeholder="What needs to be done?"
        rows={2}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey) submit(event);
          if (event.key === 'Escape') onClose();
        }}
      />
      <div className="composer__actions">
        <button type="submit" className="button button--primary button--small">
          Add card
        </button>
        <button type="button" className="button button--ghost button--small" onClick={onClose}>
          Cancel
        </button>
      </div>
    </form>
  );
}
