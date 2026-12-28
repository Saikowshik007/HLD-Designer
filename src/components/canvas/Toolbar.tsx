import { useEffect } from 'react';
import { useCanvasStore } from '@/store/canvasStore';
import { Hand, MousePointer, Pencil, Trash2, Undo, Redo, StickyNote as StickyNoteIcon } from 'lucide-react';
import clsx from 'clsx';
import { noteCategories } from '@/data/noteCategories';

export const Toolbar = () => {
  const { tool, selectedId, editingTextId, elements, editText, selectElement, setTool, deleteElement, undo, redo, canUndo, canRedo, updateElement } = useCanvasStore();

  const selectedElement = elements.find(el => el.id === selectedId);
  const isStickyNoteSelected = selectedElement?.type === 'sticky-note';

  const objectLabels = elements.map((element) => {
    const label = element.text?.trim().split('\n')[0].slice(0, 72);
    return label || (element.type === 'sticky-note' ? 'Sticky note' : element.type.replace(/-/g, ' '));
  });
  const totals = new Map<string, number>();
  const counts = new Map<string, number>();
  for (const label of objectLabels) totals.set(label, (totals.get(label) ?? 0) + 1);
  const objectOptions = objectLabels.map((label) => {
    const number = (counts.get(label) ?? 0) + 1;
    counts.set(label, number);
    return totals.get(label) === 1 ? label : `${label} (${number})`;
  });

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.target as HTMLElement | null)?.closest('input, textarea, select, [contenteditable="true"]')) return;
      if (document.querySelector('[aria-modal="true"], dialog[open]')) return;
      const canvas = useCanvasStore.getState();
      const modifier = event.ctrlKey || event.metaKey;
      const key = event.key.toLowerCase();
      if (key === 'f2' && canvas.selectedId && canvas.elements.some((element) => element.id === canvas.selectedId && element.type !== 'connector')) {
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

  const tools = [
    { id: 'select' as const, icon: MousePointer, label: 'Select & Move' },
    { id: 'pan' as const, icon: Hand, label: 'Pan canvas' },
    { id: 'sticky-note' as const, icon: StickyNoteIcon, label: 'Sticky Note' },
  ];

  return (
    <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900">
      <div className="flex items-center gap-1 border-r border-gray-300 dark:border-gray-600 pr-2">
        {tools.map((t) => {
          const Icon = t.icon;
          const isActive = tool === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTool(t.id)}
              className={clsx(
                'p-2 rounded-lg transition-colors relative',
                isActive
                  ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400'
                  : 'hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200'
              )}
              title={t.label}
              aria-label={t.label}
              aria-pressed={isActive}
            >
              <Icon className="w-5 h-5" />
            </button>
          );
        })}
      </div>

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
        onClick={() => { if (selectedId) editText(selectedId); }}
        disabled={!selectedElement || selectedElement.type === 'connector' || editingTextId !== null}
        aria-label="Edit selected text"
        title="Edit selected text (F2)"
        className="flex items-center gap-1.5 rounded-lg p-2 text-slate-700 hover:bg-slate-100 disabled:text-slate-400 disabled:hover:bg-transparent dark:text-slate-200 dark:hover:bg-slate-800"
      >
        <Pencil className="h-4 w-4" aria-hidden="true" />
        <span className="hidden text-sm sm:inline">Edit text</span>
      </button>
      <button
        onClick={() => { if (selectedId) deleteElement(selectedId); }}
        disabled={!selectedId}
        aria-label="Delete selected component"
        className="rounded-lg p-2 text-red-600 hover:bg-red-100 disabled:text-slate-400 disabled:hover:bg-transparent dark:text-red-400 dark:hover:bg-red-900/30"
        title="Delete selected component (Delete)"
      >
        <Trash2 className="h-5 w-5" />
      </button>
      <div className="flex min-h-8 min-w-0 basis-full items-center gap-2 lg:basis-auto">
        <select
          aria-label="Select canvas object"
          className="min-w-0 max-w-40 rounded border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-700 disabled:opacity-50 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
          disabled={elements.length === 0}
          value={selectedId ?? ''}
          onChange={(event) => {
            if (tool !== 'select') setTool('select');
            selectElement(event.target.value || null);
          }}
        >
          <option value="">Find on canvas</option>
          {elements.map((element, index) => <option key={element.id} value={element.id}>{objectOptions[index]}</option>)}
        </select>
        {isStickyNoteSelected && selectedElement && (
          <select
            aria-label="Note category"
            className="min-w-0 max-w-40 rounded border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-700 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
            value={selectedElement.category ?? 'general'}
            onChange={(event) => updateElement(selectedElement.id, { category: event.target.value as keyof typeof noteCategories })}
          >
            {Object.entries(noteCategories).map(([id, category]) => <option key={id} value={id}>{category.label}</option>)}
          </select>
        )}
        {tool === 'sticky-note' && <span className="text-xs text-slate-600 dark:text-slate-300">Place a note, then type</span>}
      </div>
    </div>
  );
};
