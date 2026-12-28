import { AppWindow, Box, Database, Globe, HardDrive, Layers, ListOrdered, Network, Server, Zap } from 'lucide-react';
import type { DesignElement } from '@/types';

const components = [
  { label: 'Client', icon: AppWindow, type: 'rectangle', accent: '#5b55a5' },
  { label: 'API Gateway', icon: Network, type: 'rectangle', accent: '#295da2' },
  { label: 'Load Balancer', icon: Layers, type: 'rectangle', accent: '#295da2' },
  { label: 'Service', icon: Server, type: 'server-stack', accent: '#295da2' },
  { label: 'Worker', icon: Box, type: 'server-stack', accent: '#985823' },
  { label: 'Database', icon: Database, type: 'database', accent: '#08766a' },
  { label: 'Cache', icon: Zap, type: 'database', accent: '#08766a' },
  { label: 'Queue', icon: ListOrdered, type: 'rectangle', accent: '#985823' },
  { label: 'Object Storage', icon: HardDrive, type: 'cylinder', accent: '#08766a' },
  { label: 'External Service', icon: Globe, type: 'cloud', accent: '#5b55a5' },
] as const;

export function ComponentPalette({ onAdd, disabled }: {
  onAdd: (item: Omit<DesignElement, 'id'>) => void;
  disabled: boolean;
}) {
  return (
    <div className="grid grid-cols-2 gap-2 p-3">
      {components.map(({ label, icon: Icon, type, accent }) => (
        <button
          key={label}
          type="button"
          disabled={disabled}
          title={`Click to add ${label}`}
          className="flex min-h-16 flex-col items-start justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-left text-xs font-medium leading-tight text-slate-700 hover:border-primary-400 hover:bg-primary-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          onClick={() => onAdd({ type, x: 0, y: 0, width: 148, height: 70, text: label, stroke: accent })}
        >
          <Icon className="h-4 w-4" style={{ color: accent }} aria-hidden="true" />
          {label}
        </button>
      ))}
    </div>
  );
}
