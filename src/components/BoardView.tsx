import {
  closestCenter,
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import {
  horizontalListSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
} from '@dnd-kit/sortable';
import { useMemo, useState, type FormEvent } from 'react';
import { isEmptyFilter, matchesCard, type CardFilter } from '../lib/filter';
import { useStore } from '../state/store';
import type { Board, Card } from '../types';
import { CardFace } from './CardItem';
import { ColumnView } from './ColumnView';
import { Icon } from './Icon';

interface BoardViewProps {
  board: Board;
  filter: CardFilter;
  composerColumnId: string | null;
  onComposerChange: (columnId: string | null) => void;
  onOpenCard: (id: string) => void;
}

type ColumnCards = Record<string, string[]>;

export function BoardView({ board, filter, composerColumnId, onComposerChange, onOpenCard }: BoardViewProps) {
  const { state, actions } = useStore();
  const [activeId, setActiveId] = useState<string | null>(null);
  /** Local preview of card positions while a card is being dragged. */
  const [preview, setPreview] = useState<ColumnCards | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      keyboardCodes: { start: ['Space'], cancel: ['Escape'], end: ['Space', 'Enter'] },
    }),
  );

  const filtering = !isEmptyFilter(filter);
  const columnCards: ColumnCards = useMemo(() => {
    if (preview) return preview;
    return Object.fromEntries(board.columnIds.map((id) => [id, state.columns[id]?.cardIds ?? []]));
  }, [preview, board.columnIds, state.columns]);

  const visibleCards = (columnId: string): Card[] => {
    const cards = (columnCards[columnId] ?? [])
      .map((id) => state.cards[id])
      .filter((card): card is Card => card !== undefined);
    return filtering ? cards.filter((card) => matchesCard(card, board.labels, filter)) : cards;
  };

  const findContainer = (id: string, cards: ColumnCards): string | undefined =>
    id in cards ? id : Object.keys(cards).find((columnId) => cards[columnId]?.includes(id));

  const activeType = activeId ? (activeId in state.columns ? 'column' : 'card') : null;

  // Columns only collide with columns; cards use corners so empty columns are easy targets.
  const collisionDetection: CollisionDetection = (args) => {
    if (activeType === 'column') {
      return closestCenter({
        ...args,
        droppableContainers: args.droppableContainers.filter((c) => c.data.current?.type === 'column'),
      });
    }
    return closestCorners(args);
  };

  const onDragStart = ({ active }: DragStartEvent) => {
    setActiveId(String(active.id));
    if (active.data.current?.type === 'card') setPreview(columnCards);
  };

  const onDragOver = ({ active, over }: DragOverEvent) => {
    if (!over || !preview || active.data.current?.type !== 'card') return;
    const activeKey = String(active.id);
    const overKey = String(over.id);
    const from = findContainer(activeKey, preview);
    const to = findContainer(overKey, preview);
    if (!from || !to || from === to) return;

    setPreview((current) => {
      if (!current) return current;
      const fromCards = (current[from] ?? []).filter((id) => id !== activeKey);
      const toCards = [...(current[to] ?? [])];
      const overIndex = toCards.indexOf(overKey);
      const index = overIndex === -1 ? toCards.length : overIndex;
      toCards.splice(index, 0, activeKey);
      return { ...current, [from]: fromCards, [to]: toCards };
    });
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    const activeKey = String(active.id);
    const currentPreview = preview;
    setActiveId(null);
    setPreview(null);
    if (!over) return;
    const overKey = String(over.id);

    if (active.data.current?.type === 'column') {
      const toIndex = board.columnIds.indexOf(overKey);
      if (toIndex !== -1 && activeKey !== overKey) actions.moveColumn(board.id, activeKey, toIndex);
      return;
    }

    if (!currentPreview) return;
    const columnId = findContainer(activeKey, currentPreview);
    if (!columnId) return;
    const cards = currentPreview[columnId] ?? [];
    const overIndex = cards.indexOf(overKey);
    const toIndex = overIndex === -1 ? cards.indexOf(activeKey) : overIndex;
    actions.moveCard(activeKey, columnId, toIndex);
  };

  const activeCard = activeType === 'card' && activeId ? state.cards[activeId] : undefined;
  const activeColumn = activeType === 'column' && activeId ? state.columns[activeId] : undefined;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collisionDetection}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDragCancel={() => {
        setActiveId(null);
        setPreview(null);
      }}
    >
      <div className="board" role="list" aria-label={`Columns of ${board.title}`}>
        <SortableContext items={board.columnIds} strategy={horizontalListSortingStrategy}>
          {board.columnIds.map((columnId) => {
            const column = state.columns[columnId];
            if (!column) return null;
            return (
              <div role="listitem" key={columnId} className="board__slot">
                <ColumnView
                  boardId={board.id}
                  column={column}
                  cards={visibleCards(columnId)}
                  totalCount={column.cardIds.length}
                  labels={board.labels}
                  filtering={filtering}
                  composerOpen={composerColumnId === columnId}
                  onComposerChange={(open) => onComposerChange(open ? columnId : null)}
                  onOpenCard={onOpenCard}
                />
              </div>
            );
          })}
        </SortableContext>
        <div role="listitem" className="board__slot">
          <AddColumn onAdd={(title) => actions.addColumn(board.id, title)} />
        </div>
      </div>

      <DragOverlay dropAnimation={{ duration: 180, easing: 'cubic-bezier(0.2, 0, 0, 1)' }}>
        {activeCard && (
          <div className="card card--overlay">
            <div className="card__button">
              <CardFace card={activeCard} labels={board.labels} />
            </div>
          </div>
        )}
        {activeColumn && (
          <div className="column column--overlay">
            <header className="column__header">
              <h3 className="column__title">{activeColumn.title}</h3>
              <span className="column__count">{activeColumn.cardIds.length}</span>
            </header>
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}

function AddColumn({ onAdd }: { onAdd: (title: string) => void }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return;
    onAdd(title);
    setTitle('');
  };

  if (!open) {
    return (
      <button type="button" className="add-column" onClick={() => setOpen(true)}>
        <Icon name="plus" size={16} /> Add column
      </button>
    );
  }

  return (
    <form className="add-column add-column--open" onSubmit={submit}>
      <input
        autoFocus
        aria-label="Column title"
        placeholder="Column title"
        value={title}
        maxLength={200}
        onChange={(event) => setTitle(event.target.value)}
        onKeyDown={(event) => event.key === 'Escape' && setOpen(false)}
      />
      <div className="composer__actions">
        <button type="submit" className="button button--primary button--small">
          Add column
        </button>
        <button type="button" className="button button--ghost button--small" onClick={() => setOpen(false)}>
          Cancel
        </button>
      </div>
    </form>
  );
}
