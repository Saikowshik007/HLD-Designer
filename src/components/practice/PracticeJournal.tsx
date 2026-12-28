import { useEffect, useRef, useState } from 'react';
import { AttemptReview, formatDuration } from './AttemptReview';
import { practiceQuestions, type PracticeQuestion } from '@/data/practiceQuestions';
import { loadAttempts, type PracticeAttempt } from '@/services/practiceJournal';

const primary = 'rounded-md bg-primary-700 px-4 py-2 font-medium text-white hover:bg-primary-800 disabled:opacity-50';
const secondary = 'rounded-md border border-slate-300 bg-white px-4 py-2 font-medium hover:bg-slate-50';
const input = 'w-full rounded-md border border-slate-300 bg-white px-3 py-2';

export function PracticeJournal({ initialAttempt, onStart, onClose }: {
  initialAttempt?: PracticeAttempt;
  onStart: (question: PracticeQuestion) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { dialog.current?.showModal(); }, []);
  const [attempts, setAttempts] = useState<PracticeAttempt[]>(initialAttempt ? [initialAttempt] : []);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<PracticeAttempt | undefined>(initialAttempt);
  const [comparisonId, setComparisonId] = useState('');

  useEffect(() => {
    let mounted = true;
    loadAttempts()
      .then((saved) => { if (mounted) setAttempts(saved); })
      .catch(() => { if (mounted) setError('Could not open the practice journal in this browser.'); })
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, []);

  function review(attempt: PracticeAttempt) {
    setSelected(attempt);
    setComparisonId('');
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
    <dialog
      ref={dialog}
      aria-labelledby="practice-journal-title"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-6xl overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 text-slate-900 shadow-xl backdrop:bg-slate-950/60"
    >
      <header className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b bg-white px-5 py-3">
        <h1 id="practice-journal-title" className="font-semibold">Practice journal</h1>
        <button className={secondary} onClick={onClose}>Close</button>
      </header>
      <div className="space-y-6 px-5 py-6">
      {selected && question ? (
        <>
          <button className={secondary} onClick={() => setSelected(undefined)}>Back to practice</button>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-3xl font-semibold tracking-tight">{question.title}</h1>
              <a className="text-sm font-medium text-primary-700 underline" href={question.reference} target="_blank" rel="noreferrer">Read the worked design</a>
            </div>
            <button className={primary} onClick={() => onStart(question)}>Retry this question</button>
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
            <p className="text-sm text-slate-600">Completed attempts are stored in this browser.</p>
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
                    <button className={primary} aria-label={`Start ${item.title}`} disabled={loading || Boolean(error)} onClick={() => onStart(item)}>Start</button>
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
      </div>
    </dialog>
  );
}
