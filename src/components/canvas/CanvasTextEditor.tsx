import { useId, useLayoutEffect, useRef, useState } from 'react';
import { noteCategories } from '@/data/noteCategories';
import type { DesignElement } from '@/types';

type TextChanges = Pick<DesignElement, 'text' | 'title' | 'category'>;

interface CanvasTextEditorProps {
  element: DesignElement;
  onFinish: (changes?: TextChanges) => void;
}

export function CanvasTextEditor({ element, onFinish }: CanvasTextEditorProps) {
  const note = element.type === 'sticky-note';
  const arrow = element.type === 'connector';
  const label = note ? 'Sticky note text' : arrow ? 'Arrow label' : 'Component label';
  const fieldId = useId();
  const [draft, setDraft] = useState(element.text ?? '');
  const [title, setTitle] = useState(element.title ?? '');
  const [category, setCategory] = useState(element.category ?? 'general');
  const field = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const closed = useRef(false);

  useLayoutEffect(() => {
    const control = field.current;
    if (!control) return;
    control.focus({ preventScroll: true });
    if (note) control.setSelectionRange(control.value.length, control.value.length);
    else control.select();
  }, [note]);

  function finish(save: boolean) {
    if (closed.current) return;
    closed.current = true;
    if (!save) {
      onFinish();
      return;
    }
    const noteTitle = title.trim();
    onFinish(note
      ? { text: draft, category, ...(noteTitle || element.title ? { title: noteTitle } : {}) }
      : { text: arrow ? draft.trim() : draft });
  }

  const fieldClass = 'w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-900 outline-none focus:border-primary-600 focus:ring-1 focus:ring-primary-600 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-100';

  return (
    <form
      className="space-y-2 p-3"
      onSubmit={(event) => { event.preventDefault(); finish(true); }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) finish(true);
      }}
      onKeyDown={(event) => {
        if (event.nativeEvent.isComposing) return;
        if (event.key === 'Escape') {
          event.preventDefault();
          finish(false);
        } else if (note && event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
          event.preventDefault();
          finish(true);
        }
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs">
        <label htmlFor={fieldId} className={note ? 'sr-only' : 'font-medium text-slate-700 dark:text-slate-200'}>{label}</label>
        {note && <>
          <input
            aria-label="Note title"
            placeholder="Title"
            className="min-w-0 flex-1 rounded border border-slate-300 bg-white px-1.5 py-1 text-slate-900 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
          <select
            aria-label="Note category"
            className="max-w-36 rounded border border-slate-300 bg-white px-1.5 py-1 text-slate-700 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
            value={category}
            onChange={(event) => setCategory(event.target.value as keyof typeof noteCategories)}
          >
            {Object.entries(noteCategories).map(([id, item]) => <option key={id} value={id}>{item.label}</option>)}
          </select>
        </>}
      </div>
      {note ? (
        <textarea
          id={fieldId}
          ref={(node) => { field.current = node; }}
          className={fieldClass}
          rows={3}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
      ) : (
        <input
          id={fieldId}
          ref={(node) => { field.current = node; }}
          className={fieldClass}
          placeholder={arrow ? 'e.g. Publishes order event' : undefined}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
      )}
      <div className="flex justify-end gap-1.5">
        <button type="button" className="rounded px-2 py-1 text-xs text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800" onClick={() => finish(false)}>Cancel</button>
        <button type="submit" className="rounded bg-primary-700 px-2.5 py-1 text-xs font-medium text-white hover:bg-primary-800">
          {note ? 'Save note' : 'Save label'}
        </button>
      </div>
    </form>
  );
}
