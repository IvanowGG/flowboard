import { useEffect, useRef } from 'react';

export interface Shortcut {
  /** Key as reported by KeyboardEvent.key, e.g. "/", "n", "?". */
  key: string;
  ctrl?: boolean;
  shift?: boolean;
  /** Also fire while the user is typing in a field. */
  allowInInputs?: boolean;
  handler: (event: KeyboardEvent) => void;
}

export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement
  );
}

/** Registers global keyboard shortcuts. Ignored while a modal dialog is open. */
export function useShortcuts(shortcuts: Shortcut[]) {
  const ref = useRef(shortcuts);
  useEffect(() => {
    ref.current = shortcuts;
  });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey) return;
      if (document.querySelector('dialog[open]')) return;
      const ctrl = event.ctrlKey || event.metaKey;
      for (const shortcut of ref.current) {
        if (shortcut.key.toLowerCase() !== event.key.toLowerCase()) continue;
        if (Boolean(shortcut.ctrl) !== ctrl) continue;
        if (shortcut.shift !== undefined && shortcut.shift !== event.shiftKey) continue;
        if (!shortcut.allowInInputs && isTypingTarget(event.target)) continue;
        event.preventDefault();
        shortcut.handler(event);
        return;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
}
