import { Modal } from './Modal';

const SHORTCUTS: [keys: string[], description: string][] = [
  [['/'], 'Focus search'],
  [['n'], 'New card in the first column'],
  [['t'], 'Toggle light / dark theme'],
  [['Ctrl', 'Z'], 'Undo'],
  [['Ctrl', 'Shift', 'Z'], 'Redo'],
  [['Space'], 'Pick up / drop a focused card or column'],
  [['←', '↑', '→', '↓'], 'Move the picked-up item'],
  [['Enter'], 'Open the focused card'],
  [['Esc'], 'Cancel drag, close dialogs, clear search'],
  [['?'], 'Show this help'],
];

export function ShortcutsDialog({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="Keyboard shortcuts" onClose={onClose} labelledBy="shortcuts-title">
      <dl className="shortcuts">
        {SHORTCUTS.map(([keys, description]) => (
          <div key={description} className="shortcuts__row">
            <dt>
              {keys.map((key) => (
                <kbd key={key}>{key}</kbd>
              ))}
            </dt>
            <dd>{description}</dd>
          </div>
        ))}
      </dl>
      <p className="muted shortcuts__hint">
        Search operators: <code>#bug</code>, <code>label:design</code>, <code>due:overdue</code>, <code>due:today</code>,{' '}
        <code>due:week</code>, <code>due:none</code>, and <code>"quoted phrases"</code>.
      </p>
    </Modal>
  );
}
