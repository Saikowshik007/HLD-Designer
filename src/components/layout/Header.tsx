import { useRef, useState } from 'react';
import { FilePlus, FolderOpen, LogOut, Menu, Save, Settings } from 'lucide-react';
import { SettingsModal } from '@/components/settings/SettingsModal';

interface HeaderProps {
  designTitle: string;
  onTitleChange: (title: string) => void;
  saveStatus: string;
  busy: boolean;
  ready: boolean;
  onSave: () => void;
  onNewDesign: () => void;
  onShowDesigns: () => void;
  onPractice: () => void;
  onSignOut: () => void;
}

const menuItem = 'flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm hover:bg-slate-100 disabled:opacity-50 dark:hover:bg-slate-700';

export function Header({
  designTitle, onTitleChange, saveStatus, busy, ready, onSave, onNewDesign, onShowDesigns, onPractice, onSignOut,
}: HeaderProps) {
  const [showSettings, setShowSettings] = useState(false);
  const menu = useRef<HTMLDetailsElement>(null);
  const closeMenu = () => menu.current?.removeAttribute('open');

  return (
    <header className="z-20 border-b border-slate-200 bg-white px-4 py-2.5 text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
      <div className="flex items-center gap-2 sm:gap-4">
        <span className="hidden shrink-0 font-semibold text-primary-700 dark:text-primary-300 sm:inline">HLD Designer</span>
        <div className="min-w-0 flex-1 sm:border-l sm:border-slate-200 sm:pl-4 dark:sm:border-slate-700">
          <input
            aria-label="Design title"
            className="w-full rounded border border-transparent bg-transparent px-1.5 py-0.5 font-semibold hover:border-slate-300 focus:border-primary-500 focus:outline-none dark:hover:border-slate-600"
            value={designTitle}
            disabled={!ready}
            onChange={(event) => onTitleChange(event.target.value)}
            onBlur={() => onTitleChange(designTitle.trim() || 'Untitled Design')}
            onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); }}
          />
          <p role="status" className="px-1.5 text-xs text-slate-600 dark:text-slate-300">{saveStatus}</p>
        </div>
        <button type="button" className="hidden rounded-md px-3 py-2 text-sm font-medium hover:bg-slate-100 disabled:opacity-50 dark:hover:bg-slate-800 md:block" disabled={busy || !ready} onClick={onPractice}>
          Practice journal
        </button>
        <button type="button" className="flex items-center gap-1.5 rounded-md bg-primary-700 px-3 py-2 text-sm font-medium text-white hover:bg-primary-800 disabled:opacity-50" disabled={busy || !ready} onClick={onSave}>
          <Save aria-hidden="true" className="h-4 w-4" /> Save
        </button>
        <details className="relative" ref={menu} onKeyDown={(event) => { if (event.key === 'Escape') closeMenu(); }}>
          <summary className="flex cursor-pointer list-none items-center gap-1.5 rounded-md border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-100 dark:border-slate-600 dark:hover:bg-slate-800">
            <Menu aria-hidden="true" className="h-4 w-4" /> Workspace
          </summary>
          <div className="absolute right-0 mt-2 w-48 rounded-lg border border-slate-200 bg-white p-1.5 shadow-lg dark:border-slate-700 dark:bg-slate-800">
            <button className={menuItem} disabled={busy || !ready} onClick={() => { closeMenu(); onNewDesign(); }}><FilePlus className="h-4 w-4" /> New design</button>
            <button className={menuItem} disabled={busy || !ready} onClick={() => { closeMenu(); onShowDesigns(); }}><FolderOpen className="h-4 w-4" /> Saved designs</button>
            <button className={`${menuItem} md:hidden`} disabled={busy || !ready} onClick={() => { closeMenu(); onPractice(); }}>Practice journal</button>
            <button className={menuItem} onClick={() => { closeMenu(); setShowSettings(true); }}><Settings className="h-4 w-4" /> Settings</button>
            <button className={menuItem} disabled={busy} onClick={() => { closeMenu(); onSignOut(); }}><LogOut className="h-4 w-4" /> Sign out</button>
          </div>
        </details>
      </div>
      {showSettings && <SettingsModal onClose={() => setShowSettings(false)} />}
    </header>
  );
}
