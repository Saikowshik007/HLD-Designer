import { useEffect, useState, type FormEvent, type RefObject } from 'react';
import type Konva from 'konva';
import { formatDuration } from './AttemptReview';
import type { PracticeQuestion } from '@/data/practiceQuestions';
import { rubric, saveAttempt, type PracticeAttempt } from '@/services/practiceJournal';
import { useCanvasStore } from '@/store/canvasStore';

const primary = 'rounded-md bg-primary-700 px-4 py-2 font-medium text-white hover:bg-primary-800 disabled:opacity-50';
const secondary = 'rounded-md border border-slate-300 px-4 py-2 font-medium hover:bg-slate-50 dark:border-slate-600 dark:hover:bg-slate-800';
const input = 'w-full rounded-md border border-slate-300 bg-white px-3 py-2 dark:border-slate-600 dark:bg-slate-800';
const timeLimit = 40 * 60;

async function captureDiagram(layer: Konva.Layer) {
  const bounds = layer.getClientRect();
  const canvas = layer.toCanvas({
    x: Math.floor(bounds.x) - 16,
    y: Math.floor(bounds.y) - 16,
    width: Math.ceil(bounds.width) + 34,
    height: Math.ceil(bounds.height) + 34,
    pixelRatio: 2,
  });
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Could not render the diagram.');
  context.globalCompositeOperation = 'destination-over';
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('Could not export the diagram.')), 'image/png');
  });
}

export function PracticeSession({ question, diagramLayer, onFinish, onDiscard }: {
  question: PracticeQuestion;
  diagramLayer: RefObject<Konva.Layer>;
  onFinish: (attempt: PracticeAttempt) => void;
  onDiscard: () => void;
}) {
  const [startedAt] = useState(Date.now);
  const [elapsed, setElapsed] = useState(0);
  const [notes, setNotes] = useState('');
  const [nextDrill, setNextDrill] = useState('');
  const [scores, setScores] = useState<PracticeAttempt['scores']>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const hasElements = useCanvasStore((state) => state.elements.length > 0);

  useEffect(() => {
    const timer = window.setInterval(() => setElapsed(Math.floor((Date.now() - startedAt) / 1000)), 1000);
    const protectSession = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', protectSession);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('beforeunload', protectSession);
    };
  }, [startedAt]);

  async function finish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const layer = diagramLayer.current;
    if (saving || !layer || !hasElements) return;
    setSaving(true);
    setError('');
    const completedAt = Date.now();
    try {
      useCanvasStore.getState().selectElement(null);
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      const attempt: PracticeAttempt = {
        id: crypto.randomUUID(),
        questionId: question.id,
        completedAt,
        durationSeconds: Math.floor((completedAt - startedAt) / 1000),
        diagram: await captureDiagram(layer),
        notes: notes.trim(),
        nextDrill: nextDrill.trim(),
        scores,
      };
      await saveAttempt(attempt);
      onFinish(attempt);
    } catch {
      setError('Could not save this attempt. Your work is still open. Try saving again.');
      setSaving(false);
    }
  }

  return (
    <aside aria-label="Practice attempt" className="max-h-[40dvh] shrink-0 overflow-y-auto border-t border-slate-200 bg-white text-slate-900 lg:max-h-none lg:w-80 lg:border-l lg:border-t-0 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
      <header className="space-y-3 border-b border-slate-200 px-4 py-4 dark:border-slate-700">
        <div>
          <h1 className="text-xl font-semibold">{question.title}</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{question.prompt}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-lg border px-4 py-2 text-sm font-semibold tabular-nums">
            {formatDuration(Math.abs(timeLimit - elapsed))} {elapsed > timeLimit ? 'over time' : 'remaining'}
          </div>
          <button className={secondary} disabled={saving} onClick={() => {
            if ((!hasElements && !notes && !nextDrill && Object.keys(scores).length === 0) ||
                window.confirm('Discard this unsaved attempt?')) onDiscard();
          }}>Exit practice</button>
        </div>
      </header>
      <form className="space-y-4 p-4" onSubmit={finish}>
        <h2 className="text-lg font-semibold">Debrief</h2>
        <label className="block text-sm font-medium">
          Notes
          <textarea className={input} rows={5} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Requirements, decisions, and gaps" />
        </label>
        <fieldset className="space-y-2 text-sm">
          <legend className="mb-2 font-semibold">Self-assessment</legend>
          {rubric.map((item, index) => (
            <div className="flex items-center justify-between gap-2" key={item}>
              <label htmlFor={`practice-score-${index}`}>{item}</label>
              <select
                id={`practice-score-${index}`}
                className="rounded border border-slate-300 bg-white p-1 dark:border-slate-600 dark:bg-slate-800"
                value={scores[item] ?? ''}
                onChange={(event) => {
                  const value = event.target.value;
                  setScores((current) => ({ ...current, [item]: value === '' ? undefined : Number(value) }));
                }}
              >
                <option value="">Unscored</option>
                <option value="0">0 · Missed</option>
                <option value="1">1 · Partial</option>
                <option value="2">2 · Clear</option>
              </select>
            </div>
          ))}
        </fieldset>
        <label className="block text-sm font-medium">
          Next drill
          <textarea className={input} rows={2} value={nextDrill} onChange={(event) => setNextDrill(event.target.value)} placeholder="What will you practice next?" />
        </label>
        {error && <p className="text-sm text-red-700 dark:text-red-300" role="alert">{error}</p>}
        <button className={primary} disabled={saving || !hasElements}>{saving ? 'Saving…' : 'Finish and save'}</button>
      </form>
    </aside>
  );
}
