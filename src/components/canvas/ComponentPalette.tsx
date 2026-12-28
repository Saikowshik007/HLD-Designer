import { useState } from 'react';
import { componentTemplates, type ComponentTemplate } from '@/data/componentTemplates';
import { useCanvasStore } from '@/store/canvasStore';
import type { DesignElement } from '@/types';
import { ChevronDown, ChevronRight } from 'lucide-react';

export const ComponentPalette = ({ getInsertionPoint }: {
  getInsertionPoint: (component: Omit<DesignElement, 'id'>) => { x: number; y: number } | undefined;
}) => {
  const { addElement, selectElement, setTool } = useCanvasStore();
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(
    new Set(['storage', 'compute', 'network'])
  );

  const categories = [
    { id: 'client', label: 'Client & UI' },
    { id: 'network', label: 'Network' },
    { id: 'compute', label: 'Compute' },
    { id: 'storage', label: 'Storage & Data' },
    { id: 'other', label: 'Other' },
  ];

  const toggleCategory = (categoryId: string) => {
    const newExpanded = new Set(expandedCategories);
    if (newExpanded.has(categoryId)) {
      newExpanded.delete(categoryId);
    } else {
      newExpanded.add(categoryId);
    }
    setExpandedCategories(newExpanded);
  };

  const handleComponentClick = (template: ComponentTemplate) => {
    const component = template.createComponent(0, 0);
    const point = getInsertionPoint(component);
    if (!point) return;
    const id = crypto.randomUUID();
    setTool('select');
    addElement({ ...component, ...point, id });
    selectElement(id);
  };

  return (
    <div className="h-full overflow-y-auto bg-white p-2.5 dark:bg-slate-900">
      {categories.map((category) => {
        const templates = componentTemplates.filter(t => t.category === category.id);
        if (templates.length === 0) return null;

        const isExpanded = expandedCategories.has(category.id);

        return (
          <div key={category.id} className="mb-2">
            <button
              onClick={() => toggleCategory(category.id)}
              aria-expanded={isExpanded}
              className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {isExpanded ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
              <span>{category.label}</span>
            </button>

            {isExpanded && (
              <div className="mt-1 space-y-0.5 border-l border-slate-200 pl-2 dark:border-slate-700">
                {templates.map((template) => (
                  <button
                    key={template.id}
                    onClick={() => handleComponentClick(template)}
                    className="flex w-full items-center gap-2.5 rounded-md px-2 py-2 text-left text-sm transition-colors hover:bg-primary-50 dark:hover:bg-primary-900/30"
                    title={`Click to add ${template.name}`}
                  >
                    <span aria-hidden="true" className="w-5 text-center text-base">
                      {template.icon}
                    </span>
                    <span className="font-medium text-slate-700 dark:text-slate-200">
                      {template.name}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })}

    </div>
  );
};
