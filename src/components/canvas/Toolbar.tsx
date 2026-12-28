import { useState, useRef, useEffect } from 'react';
import { useCanvasStore } from '@/store/canvasStore';
import { MousePointer, Trash2, ZoomIn, ZoomOut, Undo, Redo, StickyNote as StickyNoteIcon, Tag, ChevronDown } from 'lucide-react';
import clsx from 'clsx';

const CATEGORIES = [
  { id: 'functional' as const, label: 'Functional Requirements', color: '#fef3c7', stroke: '#fbbf24' },
  { id: 'non-functional' as const, label: 'Non-Functional Requirements', color: '#fecaca', stroke: '#f87171' },
  { id: 'notes' as const, label: 'Notes', color: '#d1fae5', stroke: '#34d399' },
  { id: 'general' as const, label: 'General', color: '#e0e7ff', stroke: '#818cf8' },
];

export const Toolbar = () => {
  const { tool, selectedId, elements, zoom, setTool, deleteElement, setZoom, undo, redo, canUndo, canRedo, updateElement } = useCanvasStore();
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const selectedElement = elements.find(el => el.id === selectedId);
  const isStickyNoteSelected = selectedElement?.type === 'sticky-note';

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowCategoryDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.target as HTMLElement | null)?.closest('input, textarea, select, [contenteditable="true"]')) return;
      if (document.querySelector('[aria-modal="true"]')) return;
      const canvas = useCanvasStore.getState();
      const modifier = event.ctrlKey || event.metaKey;
      const key = event.key.toLowerCase();
      if (modifier && key === 'z' && !event.shiftKey) {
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
    { id: 'sticky-note' as const, icon: StickyNoteIcon, label: 'Sticky Note' },
  ];

  return (
    <div className="flex flex-wrap items-center gap-2 p-4 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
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
            >
              <Icon className="w-5 h-5" />
            </button>
          );
        })}
      </div>

      {tool === 'select' && (
        <div className="text-sm text-gray-500 dark:text-gray-400">
          Drag to move • Double-click to edit text
        </div>
      )}

      {tool === 'sticky-note' && (
        <div className="text-sm text-gray-500 dark:text-gray-400">
          Click anywhere to add a sticky note
        </div>
      )}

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

      <div className="flex items-center gap-1 border-r border-gray-300 dark:border-gray-600 pr-2">
        <button
          onClick={() => setZoom(Math.max(0.5, zoom - 0.1))}
          className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200"
          title="Zoom Out"
        >
          <ZoomOut className="w-5 h-5" />
        </button>
        <span className="text-sm text-gray-600 dark:text-gray-300 min-w-[3rem] text-center">
          {Math.round(zoom * 100)}%
        </span>
        <button
          onClick={() => setZoom(Math.min(2, zoom + 0.1))}
          className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200"
          title="Zoom In"
        >
          <ZoomIn className="w-5 h-5" />
        </button>
      </div>

      {isStickyNoteSelected && selectedElement && (
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setShowCategoryDropdown(!showCategoryDropdown)}
                className="px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 flex items-center gap-2 border border-gray-300 dark:border-gray-600"
                title="Change note category"
              >
                <Tag className="w-4 h-4" />
                <span className="text-sm font-medium">
                  {(selectedElement.category || 'general').replace('-', ' ').toUpperCase()}
                </span>
                <ChevronDown className="w-4 h-4" />
              </button>

              {showCategoryDropdown && (
                <div className="absolute top-full mt-1 left-0 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 z-[100] min-w-[280px]">
                  <div className="p-2">
                    <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 px-2 py-1 mb-1">SELECT CATEGORY</div>
                    {CATEGORIES.map(cat => (
                      <button
                        key={cat.id}
                        onClick={() => {
                          updateElement(selectedElement.id, { category: cat.id });
                          setShowCategoryDropdown(false);
                        }}
                        className={`w-full text-left px-3 py-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-2 transition-colors ${
                          (selectedElement.category || 'general') === cat.id ? 'bg-gray-50 dark:bg-gray-700' : ''
                        }`}
                      >
                        <div
                          className="w-4 h-4 rounded border border-gray-300 dark:border-gray-600 flex-shrink-0"
                          style={{ backgroundColor: cat.color }}
                        />
                        <span className="text-sm text-gray-700 dark:text-gray-200 flex-1">{cat.label}</span>
                        {(selectedElement.category || 'general') === cat.id && (
                          <span className="text-primary-600 dark:text-primary-400 text-sm font-bold">✓</span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
      )}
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
