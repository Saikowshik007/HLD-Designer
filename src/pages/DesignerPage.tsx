import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown, MessageSquare, Shapes } from 'lucide-react';
import type Konva from 'konva';
import { useAuthStore } from '@/store/authStore';
import { useDesignStore } from '@/store/designStore';
import { useCanvasStore } from '@/store/canvasStore';
import { Header } from '@/components/layout/Header';
import { Toolbar } from '@/components/canvas/Toolbar';
import { Canvas } from '@/components/canvas/Canvas';
import { ComponentPalette } from '@/components/canvas/ComponentPalette';
import { getCanvasInsertionPoint, useCanvasViewport } from '@/components/canvas/useCanvasViewport';
import { ChatPanel } from '@/components/chat/ChatPanel';
import { DesignsList } from '@/components/design/DesignsList';
import { InterviewTopics } from '@/components/interview/InterviewTopics';
import { PracticeJournal } from '@/components/practice/PracticeJournal';
import { PracticeSession } from '@/components/practice/PracticeSession';
import type { InterviewTopic } from '@/data/interviewTopics';
import type { PracticeQuestion } from '@/data/practiceQuestions';
import type { PracticeAttempt } from '@/services/practiceJournal';
import type { Design, DesignElement } from '@/types';

const untitled = 'Untitled Design';
const panels = [
  { id: 'components', label: 'Components', icon: Shapes },
  { id: 'interview', label: 'Interview', icon: MessageSquare },
] as const;

export function DesignerPage() {
  const { user, logout } = useAuthStore();
  const userId = user?.uid;
  const { currentDesign, saveDesign, loadDesign, loadLastDesign, createNewDesign } = useDesignStore();
  const elements = useCanvasStore((state) => state.elements);
  const { container, size } = useCanvasViewport();
  const diagramLayer = useRef<Konva.Layer>(null);
  const [title, setTitle] = useState(untitled);
  const [saved, setSaved] = useState<{ elements: DesignElement[]; title: string }>();
  const [opening, setOpening] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [showDesigns, setShowDesigns] = useState(false);
  const [journal, setJournal] = useState<{ attempt?: PracticeAttempt }>();
  const [session, setSession] = useState<PracticeQuestion>();
  const [boardVersion, setBoardVersion] = useState(0);
  const [showMobileTools, setShowMobileTools] = useState(false);
  const [panel, setPanel] = useState<(typeof panels)[number]['id']>('components');
  const [topic, setTopic] = useState<InterviewTopic | null>(null);
  const pendingSave = useRef(false);
  const titleRef = useRef(untitled);
  const dirty = Boolean(!session && saved && (saved.elements !== elements || saved.title !== title));
  const busy = opening || saving;

  const changeTitle = useCallback((value: string) => {
    titleRef.current = value;
    setTitle(value);
  }, []);

  const showDesign = useCallback((design: Design | null) => {
    const canvas = useCanvasStore.getState();
    canvas.clearCanvas();
    if (design) canvas.loadElements(design.elements);
    canvas.setTool('select');
    canvas.setZoom(1);
    const name = design?.title ?? untitled;
    changeTitle(name);
    setSaved({ title: name, elements: useCanvasStore.getState().elements });
    setTopic(null);
    setBoardVersion((version) => version + 1);
  }, [changeTitle]);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    setOpening(true);
    loadLastDesign(userId).then(() => {
      if (!active) return;
      const state = useDesignStore.getState();
      if (state.error) state.createNewDesign();
      showDesign(state.error ? null : state.currentDesign);
      setError(state.error ? 'Could not load the last design.' : '');
      setOpening(false);
    });
    return () => { active = false; };
  }, [userId, loadLastDesign, showDesign]);

  const save = useCallback(async () => {
    if (!userId || opening || pendingSave.current) return false;
    pendingSave.current = true;
    setSaving(true);
    setError('');
    const snapshot = { elements: useCanvasStore.getState().elements, title: titleRef.current };
    const name = snapshot.title.trim() || untitled;
    if (snapshot.title !== name) changeTitle(name);
    try {
      await saveDesign(userId, snapshot.elements, name);
      setSaved({ ...snapshot, title: name });
      return snapshot.elements === useCanvasStore.getState().elements && name === titleRef.current;
    } catch {
      setError('Could not save. Your changes are still open.');
      return false;
    } finally {
      pendingSave.current = false;
      setSaving(false);
    }
  }, [userId, opening, saveDesign, changeTitle]);

  useEffect(() => {
    if (!dirty || busy || error || (!currentDesign && elements.length === 0 && title.trim() === untitled)) return;
    const timeout = window.setTimeout(() => void save(), 1000);
    return () => window.clearTimeout(timeout);
  }, [busy, currentDesign, dirty, elements, error, save, title]);

  useEffect(() => {
    if (!dirty) return;
    const protect = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', protect);
    return () => window.removeEventListener('beforeunload', protect);
  }, [dirty]);

  async function afterSave(action: () => void | Promise<void>) {
    if (pendingSave.current || (dirty && !await save())) return;
    await action();
  }

  function newDesign() {
    void afterSave(() => {
      createNewDesign();
      showDesign(null);
      setShowDesigns(false);
    });
  }

  async function openDesign(id: string) {
    setShowDesigns(false);
    setOpening(true);
    setError('');
    try {
      await loadDesign(id);
      showDesign(useDesignStore.getState().currentDesign);
    } catch {
      setError('Could not open the selected design.');
    } finally {
      setOpening(false);
    }
  }

  function startPractice(question: PracticeQuestion) {
    showDesign(null);
    setSession(question);
    setJournal(undefined);
  }

  function endPractice(attempt?: PracticeAttempt) {
    showDesign(useDesignStore.getState().currentDesign);
    setSession(undefined);
    setJournal({ attempt });
  }

  const status = saving ? 'Saving…' : opening ? 'Opening workspace…' : error ||
    (dirty ? 'Unsaved changes' : currentDesign ? 'Saved to cloud' : 'New design');

  return (
    <div className="flex h-dvh flex-col bg-slate-100 dark:bg-slate-950">
      <Header
        designTitle={session?.title ?? title}
        onTitleChange={changeTitle}
        saveStatus={session ? 'Timed practice attempt' : status}
        busy={busy || Boolean(session)}
        ready={!opening && !session}
        onSave={() => void save()}
        onNewDesign={newDesign}
        onShowDesigns={() => void afterSave(() => setShowDesigns(true))}
        onPractice={() => void afterSave(() => setJournal({}))}
        onSignOut={() => void afterSave(async () => {
          try { await logout(); } catch { setError('Could not sign out.'); }
        })}
      />
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <button
          className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-2 text-left text-sm font-medium dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 md:hidden"
          aria-controls="design-tools"
          aria-expanded={showMobileTools}
          onClick={() => setShowMobileTools((value) => !value)}
        >
          Design tools <ChevronDown aria-hidden="true" className={`h-4 w-4 ${showMobileTools ? 'rotate-180' : ''}`} />
        </button>
        <aside id="design-tools" aria-label="Design tools" className={`${showMobileTools ? 'flex' : 'hidden'} max-h-[28dvh] min-h-0 flex-col border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900 md:flex md:max-h-none md:w-56 md:shrink-0 md:border-r xl:w-64`}>
          <div className="flex shrink-0 gap-1 border-b border-slate-200 p-2 dark:border-slate-700">
            {panels.filter(({ id }) => !session || id === 'components').map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                aria-pressed={panel === id}
                onClick={() => setPanel(id)}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-2 text-sm font-medium ${panel === id ? 'bg-primary-50 text-primary-800 dark:bg-primary-900 dark:text-primary-100' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'}`}
              >
                <Icon aria-hidden="true" className="h-4 w-4" /> {label}
              </button>
            ))}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {session || panel === 'components' ? <ComponentPalette getInsertionPoint={() => getCanvasInsertionPoint(diagramLayer.current)} /> : <InterviewTopics
              onSelectTopic={(value) => { setTopic(value); setShowMobileTools(false); }}
              selectedTopic={topic}
            />}
          </div>
        </aside>
        <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden lg:flex-row">
          <div className="flex min-h-0 min-w-0 flex-1 flex-col">
            <Toolbar />
            <div ref={container} aria-label="Architecture canvas" role="region" className="min-h-0 flex-1 overflow-hidden">
              {!opening && size.width > 4 && size.height > 4 && <Canvas key={boardVersion} width={size.width} height={size.height} diagramLayerRef={diagramLayer} />}
            </div>
            {!session && <ChatPanel selectedTopic={topic} />}
          </div>
          {session && <PracticeSession question={session} diagramLayer={diagramLayer} onFinish={endPractice} onDiscard={() => endPractice()} />}
        </main>
      </div>
      {showDesigns && <DesignsList
        onDesignSelect={openDesign}
        onNewDesign={newDesign}
        onClose={() => setShowDesigns(false)}
        onDeleted={(id) => { if (id === currentDesign?.id) showDesign(null); }}
      />}
      {journal && <PracticeJournal initialAttempt={journal.attempt} onStart={startPractice} onClose={() => setJournal(undefined)} />}
    </div>
  );
}
