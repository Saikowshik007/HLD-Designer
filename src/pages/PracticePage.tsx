import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import type Konva from 'konva';
import { Canvas } from '@/components/canvas/Canvas';
import { ComponentPalette } from '@/components/canvas/ComponentPalette';
import { Toolbar } from '@/components/canvas/Toolbar';
import { AttemptReview, formatDuration } from '@/components/practice/AttemptReview';
import { practiceQuestions, type PracticeQuestion } from '@/data/practiceQuestions';
import { loadAttempts, rubric, saveAttempt, type PracticeAttempt } from '@/services/practiceJournal';
import { useCanvasStore } from '@/store/canvasStore';

const primary = 'rounded-md bg-primary-700 px-4 py-2 font-medium text-white hover:bg-primary-800 disabled:opacity-50';
const secondary = 'rounded-md border border-slate-300 bg-white px-4 py-2 font-medium hover:bg-slate-50';
const input = 'w-full rounded-md border border-slate-300 bg-white px-3 py-2';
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

function PracticeSession({ question, onFinish, onDiscard }: {
  question: PracticeQuestion;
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
  const [size, setSize] = useState({ width: 0, height: 0 });
  const container = useRef<HTMLDivElement>(null);
  const diagramLayer = useRef<Konva.Layer>(null);
  const hasElements = useCanvasStore((state) => state.elements.length > 0);

  function getInsertionPoint() {
    const stage = diagramLayer.current?.getStage();
    if (!stage) return;
    return stage.getAbsoluteTransform().copy().invert().point({
      x: stage.width() / 3,
      y: stage.height() / 3,
    });
  }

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

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      setSize({ width: Math.floor(entry.contentRect.width), height: Math.floor(entry.contentRect.height) });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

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
    <>
      <header className="flex flex-wrap items-center justify-between gap-4 border-b bg-white px-5 py-4">
        <div>
          <h1 className="text-xl font-semibold">{question.title}</h1>
          <p className="mt-1 text-sm text-slate-600">{question.prompt}</p>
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
      <div className="grid min-h-[calc(100vh-6rem)] grid-cols-1 lg:grid-cols-[12rem_minmax(0,1fr)_19rem]">
        <aside aria-label="Components" className="max-h-48 overflow-auto border-b bg-white lg:max-h-[calc(100vh-6rem)] lg:border-b-0 lg:border-r">
          <ComponentPalette getInsertionPoint={getInsertionPoint} />
        </aside>
        <section aria-label="Architecture canvas" className="flex min-w-0 flex-col">
          <Toolbar />
          <div className="min-h-[50vh] flex-1 overflow-hidden bg-slate-100" ref={container}>
            {size.width > 2 && size.height > 2 && (
              <Canvas width={size.width - 2} height={size.height - 2} diagramLayerRef={diagramLayer} />
            )}
          </div>
        </section>
        <form className="space-y-4 border-t bg-white p-4 lg:border-l lg:border-t-0" onSubmit={finish}>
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
                  className="rounded border border-slate-300 bg-white p-1"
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
          {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
          <button className={primary} disabled={saving || !hasElements}>{saving ? 'Saving…' : 'Finish and save'}</button>
        </form>
      </div>
    </>
  );
}

export default function PracticePage() {
  const [attempts, setAttempts] = useState<PracticeAttempt[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [active, setActive] = useState<PracticeQuestion>();
  const [selected, setSelected] = useState<PracticeAttempt>();
  const [comparisonId, setComparisonId] = useState('');

  useEffect(() => {
    let mounted = true;
    loadAttempts()
      .then((saved) => { if (mounted) setAttempts(saved); })
      .catch(() => { if (mounted) setError('Could not open the practice journal in this browser.'); })
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, []);

  function start(question: PracticeQuestion) {
    const canvas = useCanvasStore.getState();
    canvas.clearCanvas();
    canvas.setTool('select');
    canvas.setZoom(1);
    setActive(question);
  }

  function review(attempt: PracticeAttempt) {
    setSelected(attempt);
    setComparisonId('');
  }

  function finish(attempt: PracticeAttempt) {
    useCanvasStore.getState().clearCanvas();
    setAttempts((current) => [attempt, ...current]);
    setActive(undefined);
    review(attempt);
  }

  const question = practiceQuestions.find((item) => item.id === selected?.questionId);
  const questionAttempts = attempts.filter((attempt) => attempt.questionId === question?.id);
  const comparisons = questionAttempts.filter((attempt) => attempt.id !== selected?.id);
  const comparison = comparisons.find((attempt) => attempt.id === comparisonId);
  const numberOf = (attempt: PracticeAttempt) => questionAttempts.length - questionAttempts.indexOf(attempt);
  const query = search.trim().toLowerCase();
  const matchingQuestions = practiceQuestions.filter((item) =>
    `${item.title} ${item.id.replace(/-/g, ' ')} ${item.prompt}`.toLowerCase().includes(query)
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {active ? <PracticeSession question={active} onFinish={finish} onDiscard={() => {
        useCanvasStore.getState().clearCanvas();
        setActive(undefined);
      }} /> : (
        <>
          <header className="border-b bg-white">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4">
              <span className="font-semibold text-primary-700">HLD Designer</span>
              <Link className="text-sm font-medium text-slate-700 hover:underline" to="/">Cloud designer</Link>
            </div>
          </header>
          <main className="mx-auto max-w-6xl space-y-6 px-5 py-8">
            {selected && question ? (
              <>
                <button className={secondary} onClick={() => setSelected(undefined)}>Back to practice</button>
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h1 className="text-3xl font-semibold tracking-tight">{question.title}</h1>
                    <a className="text-sm font-medium text-primary-700 underline" href={question.reference} target="_blank" rel="noreferrer">Read the worked design</a>
                  </div>
                  <button className={primary} onClick={() => start(question)}>Retry this question</button>
                </div>
                {comparisons.length > 0 && (
                  <label className="flex flex-wrap items-center gap-2 text-sm font-medium">
                    Compare with
                    <select className="rounded border border-slate-300 bg-white p-2" value={comparisonId} onChange={(event) => setComparisonId(event.target.value)}>
                      <option value="">Select another attempt</option>
                      {comparisons.map((attempt) => <option key={attempt.id} value={attempt.id}>Attempt {numberOf(attempt)} · {new Date(attempt.completedAt).toLocaleString()}</option>)}
                    </select>
                  </label>
                )}
                <div className={comparison ? 'grid gap-4 md:grid-cols-2' : 'max-w-3xl'}>
                  <AttemptReview key={selected.id} attempt={selected} question={question} attemptNumber={numberOf(selected)} />
                  {comparison && <AttemptReview key={comparison.id} attempt={comparison} question={question} attemptNumber={numberOf(comparison)} />}
                </div>
              </>
            ) : (
              <>
                <div>
                  <h1 className="text-3xl font-semibold tracking-tight">System design practice</h1>
                  <p className="mt-2 text-slate-600">Draw a timed design, save your debrief, and compare attempts. Completed attempts are stored in this browser.</p>
                </div>
                {error && <p className="text-red-700" role="alert">{error}</p>}
                <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
                  <section className="space-y-4">
                    <label className="block text-sm font-medium">
                      Find a question
                      <input className={`${input} mt-1`} type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Chat, video, cache…" />
                    </label>
                    <ul className="divide-y rounded-lg border bg-white">
                      {matchingQuestions.map((item) => (
                        <li className="flex items-center justify-between gap-4 p-4" key={item.id}>
                          <div>
                            <h2 className="font-semibold">{item.title}</h2>
                            <p className="mt-1 text-sm text-slate-600">{item.prompt}</p>
                          </div>
                          <button className={primary} aria-label={`Start ${item.title}`} disabled={loading || Boolean(error)} onClick={() => start(item)}>Start</button>
                        </li>
                      ))}
                      {matchingQuestions.length === 0 && <li className="p-4 text-sm text-slate-600">No matching questions.</li>}
                    </ul>
                  </section>
                  <section className="space-y-3 rounded-lg border bg-white p-4">
                    <h2 className="text-lg font-semibold">Saved attempts</h2>
                    {loading && <p role="status">Loading attempts…</p>}
                    {!loading && !error && attempts.length === 0 && <p className="text-sm text-slate-600">Completed attempts will appear here.</p>}
                    <ul className="divide-y">
                      {attempts.map((attempt) => (
                        <li key={attempt.id}>
                          <button className="w-full rounded px-2 py-3 text-left hover:bg-slate-50" onClick={() => review(attempt)}>
                            <span className="block font-medium">{practiceQuestions.find((item) => item.id === attempt.questionId)?.title}</span>
                            <span className="text-sm text-slate-600">{new Date(attempt.completedAt).toLocaleString()} · {formatDuration(attempt.durationSeconds)}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>
                </div>
              </>
            )}
          </main>
        </>
      )}
    </div>
  );
}
