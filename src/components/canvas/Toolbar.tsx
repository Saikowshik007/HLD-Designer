import { useEffect } from 'react';
import { useCanvasStore } from '@/store/canvasStore';
import { Trash2, Undo, Redo, StickyNote as StickyNoteIcon } from 'lucide-react';
import clsx from 'clsx';

export const Toolbar = () => {
  const { tool, selectedId, setTool, deleteElement, undo, redo, canUndo, canRedo } = useCanvasStore();

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.target as HTMLElement | null)?.closest('input, textarea, select, [contenteditable="true"]')) return;
      if (document.querySelector('[aria-modal="true"], dialog[open]')) return;
      const canvas = useCanvasStore.getState();
      const modifier = event.ctrlKey || event.metaKey;
      const key = event.key.toLowerCase();
      if (key === 'escape' && canvas.tool === 'sticky-note') {
        canvas.setTool('select');
      } else if (key === 'f2' && canvas.selectedId && canvas.elements.some((element) => element.id === canvas.selectedId && element.type !== 'connector')) {
        event.preventDefault();
        canvas.editText(canvas.selectedId);
      } else if (modifier && key === 'z' && !event.shiftKey) {
        event.preventDefault();
        if (canvas.canUndo()) canvas.undo();
      } else if (modifier && (key === 'y' || (key === 'z' && event.shiftKey))) {
        event.preventDefault();
        if (canvas.canRedo()) canvas.redo();
      } else if ((key === 'delete' || key === 'backspace') && canvas.selectedId) {
        event.preventDefault();
        canvas.deleteElement(canvas.selectedId);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const placingNote = tool === 'sticky-note';
  return (
    <div className="flex shrink-0 items-center gap-2 border-b border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900">
      <button
        onClick={() => setTool(placingNote ? 'select' : 'sticky-note')}
        className={clsx(
          'flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-medium',
          placingNote
            ? 'bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-400'
            : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
        )}
        aria-label="Sticky Note"
        aria-pressed={placingNote}
      >
        <StickyNoteIcon className="h-4 w-4" aria-hidden="true" /> Note
      </button>

      <div className="flex items-center gap-1 border-r border-gray-300 dark:border-gray-600 pr-2">
        <button
          onClick={undo}
          disabled={!canUndo()}
          className={clsx(
            'p-2 rounded-lg transition-colors',
            canUndo()
              ? 'hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200'
              : 'text-gray-300 dark:text-gray-600 cursor-not-allowed'
          )}
          title="Undo (Ctrl+Z)"
        >
          <Undo className="w-5 h-5" />
        </button>
        <button
          onClick={redo}
          disabled={!canRedo()}
          className={clsx(
            'p-2 rounded-lg transition-colors',
            canRedo()
              ? 'hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200'
              : 'text-gray-300 dark:text-gray-600 cursor-not-allowed'
          )}
          title="Redo (Ctrl+Y)"
        >
          <Redo className="w-5 h-5" />
        </button>
      </div>

      <button
        onClick={() => { if (selectedId) deleteElement(selectedId); }}
        disabled={!selectedId}
        aria-label="Delete selected component"
        className="rounded-lg p-2 text-red-600 hover:bg-red-100 disabled:text-slate-400 disabled:hover:bg-transparent dark:text-red-400 dark:hover:bg-red-900/30"
        title="Delete selected component (Delete)"
      >
        <Trash2 className="h-5 w-5" />
      </button>
    </div>
  );
};
