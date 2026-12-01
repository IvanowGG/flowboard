import { useState, type FormEvent } from 'react';
import { renderMarkdown } from '../lib/markdown';
import { findColumnOfCard } from '../state/reducer';
import { useStore } from '../state/store';
import { LABEL_COLORS, type Board, type LabelColor } from '../types';
import { Checklist } from './Checklist';
import { Icon } from './Icon';
import { Modal } from './Modal';

interface CardDialogProps {
  board: Board;
  cardId: string;
  onClose: () => void;
}

export function CardDialog({ board, cardId, onClose }: CardDialogProps) {
  const { state, actions } = useStore();
  const card = state.cards[cardId];
  const columnId = findColumnOfCard(state, cardId);

  const [title, setTitle] = useState(card?.title ?? '');
  const [description, setDescription] = useState(card?.description ?? '');
  // Show rendered Markdown by default when there is a description.
  const [editingDescription, setEditingDescription] = useState(!card?.description);
  const [newLabel, setNewLabel] = useState('');
  const [newColor, setNewColor] = useState<LabelColor>('blue');

  if (!card) return null;

  const saveText = () => {
    const patch: { title?: string; description?: string } = {};
    if (title.trim() && title.trim() !== card.title) patch.title = title;
    if (description !== card.description) patch.description = description;
    if (Object.keys(patch).length > 0) actions.updateCard(card.id, patch);
  };

  const close = () => {
    saveText();
    onClose();
  };

  const toggleLabel = (labelId: string) => {
    const labelIds = card.labelIds.includes(labelId)
      ? card.labelIds.filter((id) => id !== labelId)
      : [...card.labelIds, labelId];
    actions.updateCard(card.id, { labelIds });
  };

  const createLabel = (event: FormEvent) => {
    event.preventDefault();
    const name = newLabel.trim();
    if (!name) return;
    const existing = board.labels.find((l) => l.name.toLowerCase() === name.toLowerCase());
    const label = existing ?? actions.addLabel(board.id, name, newColor);
    if (!card.labelIds.includes(label.id)) {
      actions.updateCard(card.id, { labelIds: [...card.labelIds, label.id] });
    }
    setNewLabel('');
  };

  return (
    <Modal title="Edit card" onClose={close} className="card-dialog">
      <form
        className="card-dialog__form"
        onSubmit={(event) => {
          event.preventDefault();
          close();
        }}
      >
        <label className="field">
          <span className="field__label">Title</span>
          <input
            className="input input--title"
            value={title}
            maxLength={500}
            required
            onChange={(event) => setTitle(event.target.value)}
            onBlur={saveText}
          />
        </label>

        <div className="field">
          <div className="field__head">
            <label className="field__label" htmlFor="card-description">
              Description
            </label>
            {description.trim() && (
              <button
                type="button"
                className="link-button"
                aria-pressed={!editingDescription}
                onClick={() => {
                  if (editingDescription) saveText();
                  setEditingDescription((editing) => !editing);
                }}
              >
                {editingDescription ? 'Preview' : 'Edit'}
              </button>
            )}
          </div>
          {editingDescription || !description.trim() ? (
            <textarea
              id="card-description"
              className="input"
              rows={5}
              value={description}
              placeholder="Add more detail… Markdown is supported."
              onChange={(event) => setDescription(event.target.value)}
              onBlur={saveText}
            />
          ) : (
            <div
              id="card-description"
              className="markdown"
              role="document"
              aria-label="Description preview"
              title="Double-click to edit"
              onDoubleClick={() => setEditingDescription(true)}
              // Sanitised with DOMPurify in renderMarkdown.
              dangerouslySetInnerHTML={{ __html: renderMarkdown(description) }}
            />
          )}
        </div>

        <div className="card-dialog__grid">
          <label className="field">
            <span className="field__label">Column</span>
            <select
              className="input"
              value={columnId}
              onChange={(event) => {
                const target = state.columns[event.target.value];
                if (target) actions.moveCard(card.id, target.id, target.cardIds.length);
              }}
            >
              {board.columnIds.map((id) => (
                <option key={id} value={id}>
                  {state.columns[id]?.title}
                </option>
              ))}
            </select>
          </label>

          <div className="field">
            <label className="field__label" htmlFor="card-due">
              Due date
            </label>
            <div className="field__row">
              <input
                id="card-due"
                type="date"
                className="input"
                value={card.dueDate ?? ''}
                onChange={(event) => actions.updateCard(card.id, { dueDate: event.target.value || null })}
              />
              {card.dueDate && (
                <button
                  type="button"
                  className="icon-button"
                  aria-label="Clear due date"
                  onClick={() => actions.updateCard(card.id, { dueDate: null })}
                >
                  <Icon name="x" />
                </button>
              )}
            </div>
          </div>
        </div>

        <fieldset className="field">
          <legend className="field__label">Labels</legend>
          <div className="label-picker">
            {board.labels.length === 0 && <span className="muted">No labels yet: create one below.</span>}
            {board.labels.map((label) => {
              const active = card.labelIds.includes(label.id);
              return (
                <span key={label.id} className="label-picker__item">
                  <button
                    type="button"
                    className={`chip chip--${label.color} chip--toggle ${active ? 'chip--active' : ''}`}
                    aria-pressed={active}
                    onClick={() => toggleLabel(label.id)}
                  >
                    {active && <Icon name="check" size={12} />}
                    {label.name}
                  </button>
                  <button
                    type="button"
                    className="label-picker__delete"
                    aria-label={`Delete label ${label.name} from board`}
                    title="Delete label from board"
                    onClick={() => {
                      if (window.confirm(`Delete label "${label.name}" from every card on this board?`)) {
                        actions.deleteLabel(board.id, label.id);
                      }
                    }}
                  >
                    <Icon name="x" size={12} />
                  </button>
                </span>
              );
            })}
          </div>
        </fieldset>
      </form>

      <form className="new-label" onSubmit={createLabel} aria-label="Create label">
        <input
          className="input"
          aria-label="New label name"
          placeholder="New label"
          maxLength={50}
          value={newLabel}
          onChange={(event) => setNewLabel(event.target.value)}
        />
        <div className="swatches" role="radiogroup" aria-label="Label color">
          {LABEL_COLORS.map((color) => (
            <button
              key={color}
              type="button"
              role="radio"
              aria-checked={newColor === color}
              aria-label={color}
              className={`swatch chip--${color} ${newColor === color ? 'swatch--active' : ''}`}
              onClick={() => setNewColor(color)}
            />
          ))}
        </div>
        <button type="submit" className="button button--small">
          <Icon name="tag" size={14} /> Add label
        </button>
      </form>

      <Checklist card={card} />

      <footer className="card-dialog__footer">
        <span className="muted">
          Updated {new Date(card.updatedAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
        </span>
        <div className="card-dialog__actions">
          <button
            type="button"
            className="button button--danger"
            onClick={() => {
              actions.deleteCard(card.id);
              onClose();
            }}
          >
            <Icon name="trash" size={16} /> Delete
          </button>
          <button type="button" className="button button--primary" onClick={close}>
            Done
          </button>
        </div>
      </footer>
    </Modal>
  );
}
