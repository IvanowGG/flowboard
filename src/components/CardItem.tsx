import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { dueStatus, formatDue } from '../lib/dates';
import type { Card, Label } from '../types';
import { Icon } from './Icon';

interface CardItemProps {
  card: Card;
  columnId: string;
  labels: readonly Label[];
  onOpen: (id: string) => void;
  dragDisabled?: boolean;
}

export function LabelChip({ label }: { label: Label }) {
  return <span className={`chip chip--${label.color}`}>{label.name}</span>;
}

export function DueBadge({ dueDate }: { dueDate: string }) {
  const status = dueStatus(dueDate);
  return (
    <span className={`due due--${status}`} title={`Due ${dueDate}`}>
      <Icon name="calendar" size={13} />
      {formatDue(dueDate)}
    </span>
  );
}

export function ChecklistBadge({ items }: { items: Card['checklist'] }) {
  const done = items.filter((item) => item.done).length;
  const complete = done === items.length;
  return (
    <span
      className={`checklist-badge ${complete ? 'checklist-badge--done' : ''}`}
      title={`Checklist: ${done} of ${items.length} done`}
    >
      <Icon name="check" size={13} />
      {done}/{items.length}
    </span>
  );
}

/** Presentational card, also used inside the drag overlay. */
export function CardFace({ card, labels }: { card: Card; labels: readonly Label[] }) {
  const cardLabels = labels.filter((label) => card.labelIds.includes(label.id));
  return (
    <>
      {cardLabels.length > 0 && (
        <span className="card__labels">
          {cardLabels.map((label) => (
            <LabelChip key={label.id} label={label} />
          ))}
        </span>
      )}
      <span className="card__title">{card.title}</span>
      {(card.dueDate || card.description || card.checklist.length > 0) && (
        <span className="card__meta">
          {card.dueDate && <DueBadge dueDate={card.dueDate} />}
          {card.checklist.length > 0 && <ChecklistBadge items={card.checklist} />}
          {card.description && (
            <span className="card__has-description" title="Has a description">
              <Icon name="text" size={14} />
              <span className="sr-only">Has a description</span>
            </span>
          )}
        </span>
      )}
    </>
  );
}

export function CardItem({ card, columnId, labels, onOpen, dragDisabled = false }: CardItemProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: card.id,
    data: { type: 'card', columnId },
    disabled: dragDisabled,
  });

  return (
    <li
      ref={setNodeRef}
      className={`card ${isDragging ? 'card--placeholder' : ''}`}
      style={{ transform: CSS.Translate.toString(transform), transition }}
    >
      <button
        type="button"
        className="card__button"
        onClick={() => onOpen(card.id)}
        {...attributes}
        {...listeners}
        aria-roledescription="draggable card"
        aria-label={`${card.title}. Press Enter to edit, Space to pick up.`}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            onOpen(card.id);
            return;
          }
          listeners?.onKeyDown?.(event);
        }}
      >
        <CardFace card={card} labels={labels} />
      </button>
    </li>
  );
}
