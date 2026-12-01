import { useState, type FormEvent } from 'react';
import { useStore } from '../state/store';
import type { Card } from '../types';
import { Icon } from './Icon';

/** Sub-task list inside the card dialog with a progress bar. */
export function Checklist({ card }: { card: Card }) {
  const { actions } = useStore();
  const [text, setText] = useState('');
  const [editing, setEditing] = useState<{ id: string; text: string } | null>(null);

  const done = card.checklist.filter((item) => item.done).length;
  const total = card.checklist.length;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);

  const add = (event: FormEvent) => {
    event.preventDefault();
    if (!text.trim()) return;
    actions.addChecklistItem(card.id, text);
    setText('');
  };

  const commitEdit = () => {
    if (editing) actions.updateChecklistItem(card.id, editing.id, editing.text);
    setEditing(null);
  };

  return (
    <section className="checklist" aria-labelledby="checklist-title">
      <div className="checklist__header">
        <h3 id="checklist-title" className="field__label">
          Checklist
        </h3>
        {total > 0 && (
          <span className="checklist__count" aria-label={`${done} of ${total} done`}>
            {done}/{total}
          </span>
        )}
      </div>

      {total > 0 && (
        <div
          className={`progress ${percent === 100 ? 'progress--done' : ''}`}
          role="progressbar"
          aria-label="Checklist progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
        >
          <span className="progress__bar" style={{ width: `${percent}%` }} />
        </div>
      )}

      <ul className="checklist__items">
        {card.checklist.map((item, index) => (
          <li key={item.id} className={`checklist__item ${item.done ? 'checklist__item--done' : ''}`}>
            <input
              type="checkbox"
              id={`check-${item.id}`}
              checked={item.done}
              onChange={() => actions.toggleChecklistItem(card.id, item.id)}
            />
            {editing?.id === item.id ? (
              <input
                autoFocus
                className="input checklist__edit"
                aria-label="Edit checklist item"
                value={editing.text}
                maxLength={500}
                onChange={(event) => setEditing({ id: item.id, text: event.target.value })}
                onBlur={commitEdit}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    commitEdit();
                  }
                  if (event.key === 'Escape') {
                    event.stopPropagation();
                    event.preventDefault();
                    setEditing(null);
                  }
                }}
              />
            ) : (
              <label
                htmlFor={`check-${item.id}`}
                className="checklist__text"
                onDoubleClick={(event) => {
                  event.preventDefault();
                  setEditing({ id: item.id, text: item.text });
                }}
              >
                {item.text}
              </label>
            )}
            <span className="checklist__actions">
              <button
                type="button"
                className="icon-button icon-button--subtle"
                aria-label={`Move "${item.text}" up`}
                disabled={index === 0}
                onClick={() => actions.moveChecklistItem(card.id, item.id, index - 1)}
              >
                <Icon name="chevron" size={14} className="icon--flip" />
              </button>
              <button
                type="button"
                className="icon-button icon-button--subtle"
                aria-label={`Edit "${item.text}"`}
                onClick={() => setEditing({ id: item.id, text: item.text })}
              >
                <Icon name="edit" size={14} />
              </button>
              <button
                type="button"
                className="icon-button icon-button--subtle"
                aria-label={`Remove "${item.text}"`}
                onClick={() => actions.removeChecklistItem(card.id, item.id)}
              >
                <Icon name="x" size={14} />
              </button>
            </span>
          </li>
        ))}
      </ul>

      <form className="checklist__add" onSubmit={add}>
        <input
          className="input"
          aria-label="New checklist item"
          placeholder="Add an item…"
          maxLength={500}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <button type="submit" className="button button--small">
          <Icon name="plus" size={14} /> Add
        </button>
      </form>
    </section>
  );
}
