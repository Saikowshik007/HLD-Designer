import {
  Activity, AppWindow, Bell, Box, CalendarClock, Cloud, CreditCard,
  Database, FileText, Folder, Gauge, Globe, HardDrive, Layers, LineChart, ListOrdered, Mail, Network,
  Plug, Radio, Route, Search, Server, Shield, Smartphone, Webhook, Zap,
} from 'lucide-react';
import type { DesignElement } from '@/types';

const groups = [
  {
    label: 'Clients',
    accent: '#5b55a5',
    components: [
      ['Client/UI', 'circle', AppWindow],
      ['Mobile App', 'circle', Smartphone],
    ],
  },
  {
    label: 'Networking',
    accent: '#295da2',
    components: [
      ['API Gateway', 'hexagon', Network],
      ['Load Balancer', 'rectangle', Layers],
      ['CDN', 'cloud', Globe],
      ['Proxy/Reverse Proxy', 'rectangle', Route],
      ['Rate Limiter', 'diamond', Gauge],
      ['Service Mesh', 'hexagon', Network],
      ['Webhook', 'rectangle', Webhook],
      ['DNS', 'cloud', Globe],
      ['Third-party API', 'rectangle', Plug],
    ],
  },
  {
    label: 'Compute',
    accent: '#5546a6',
    components: [
      ['Microservice', 'server-stack', Box],
      ['Server', 'server-stack', Server],
      ['Worker/Background Job', 'server-stack', Zap],
      ['Container/K8s', 'cube', Box],
      ['Web Server', 'server-stack', Globe],
      ['Scheduler/Cron', 'rectangle', CalendarClock],
    ],
  },
  {
    label: 'Storage and data',
    accent: '#08766a',
    components: [
      ['Database', 'database', Database],
      ['Cache', 'database', Zap],
      ['Object Storage', 'cloud', Cloud],
      ['Search Engine', 'hexagon', Search],
      ['File Storage', 'database', Folder],
      ['Backup Service', 'database', HardDrive],
    ],
  },
  {
    label: 'Services and messaging',
    accent: '#985823',
    components: [
      ['Message Queue', 'rectangle', ListOrdered],
      ['Auth Service', 'rectangle', Shield],
      ['Monitoring/Metrics', 'rectangle', Activity],
      ['Notification Service', 'rectangle', Bell],
      ['Event Stream', 'rectangle', Radio],
      ['Analytics', 'rectangle', LineChart],
      ['Email Service', 'rectangle', Mail],
      ['Logging Service', 'rectangle', FileText],
      ['Payment Gateway', 'rectangle', CreditCard],
    ],
  },
] as const;

export function ComponentPalette({ onAdd, disabled }: {
  onAdd: (item: Omit<DesignElement, 'id'>) => void;
  disabled: boolean;
}) {
  return (
    <div className="space-y-3 p-3">
      {groups.map(({ label, accent, components }) => (
        <details className="rounded-lg border border-slate-200 dark:border-slate-700" key={label} open>
          <summary className="cursor-pointer px-2.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200">{label}</summary>
          <div className="grid grid-cols-2 gap-1.5 px-1.5 pb-1.5">
            {components.map(([name, type, Icon]) => (
              <button
                key={name}
                type="button"
                disabled={disabled}
                title={`Click to add ${name}`}
                className="flex min-h-14 flex-col items-start justify-center gap-1 rounded-md px-2 py-1.5 text-left text-xs font-medium leading-tight text-slate-700 hover:bg-primary-50 disabled:opacity-50 dark:text-slate-200 dark:hover:bg-slate-800"
                onClick={() => onAdd({
                  type,
                  x: 0,
                  y: 0,
                  width: type === 'circle' ? 112 : 148,
                  height: type === 'circle' ? 112 : type === 'diamond' ? 94 : 74,
                  text: name,
                  stroke: accent,
                })}
              >
                <Icon className="h-4 w-4" style={{ color: accent }} aria-hidden="true" />
                {name}
              </button>
            ))}
          </div>
        </details>
      ))}
    </div>
  );
}
