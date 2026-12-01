import { useState } from 'react';

interface InlineEditProps {
  value: string;
  label: string;
  onSave: (value: string) => void;
  className?: string;
  as?: 'h1' | 'h2' | 'h3';
}

/** Text that turns into an input on click; Enter/blur saves, Escape cancels. */
export function InlineEdit({ value, label, onSave, className, as: Tag = 'h3' }: InlineEditProps) {
  const [draft, setDraft] = useState<string | null>(null);

  if (draft === null) {
    return (
      <Tag className={className}>
        <button
          type="button"
          className="inline-edit__display"
          title={`Rename (${label.toLowerCase()})`}
          onClick={() => setDraft(value)}
        >
          {value}
        </button>
      </Tag>
    );
  }

  const commit = () => {
    const next = draft.trim();
    if (next && next !== value) onSave(next);
    setDraft(null);
  };

  return (
    <input
      autoFocus
      aria-label={label}
      className={`inline-edit__input ${className ?? ''}`}
      value={draft}
      maxLength={200}
      onChange={(event) => setDraft(event.target.value)}
      onFocus={(event) => event.target.select()}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === 'Enter') commit();
        if (event.key === 'Escape') setDraft(null);
      }}
    />
  );
}
