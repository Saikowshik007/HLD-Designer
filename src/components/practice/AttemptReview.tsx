import { useEffect, useState } from 'react';
import type { PracticeQuestion } from '@/data/practiceQuestions';
import { rubric, type PracticeAttempt } from '@/services/practiceJournal';

export function formatDuration(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function AttemptReview({ attempt, question, attemptNumber }: {
  attempt: PracticeAttempt;
  question: PracticeQuestion;
  attemptNumber: number;
}) {
  const [preview, setPreview] = useState('');
  const date = new Date(attempt.completedAt);
  const basename = `${question.id}-${date.toISOString().slice(0, 10)}-${attempt.id.slice(0, 8)}`;

  useEffect(() => {
    const url = URL.createObjectURL(attempt.diagram);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [attempt.diagram]);

  function exportNotes() {
    const markdown = [
      `# ${question.title} · Attempt ${attemptNumber}`,
      question.prompt,
      `Completed ${date.toISOString()} · Elapsed ${formatDuration(attempt.durationSeconds)}`,
      `![Architecture diagram](${basename}.png)`,
      '## Notes', attempt.notes,
      '## Self-assessment',
      rubric.map((item) => `- ${item}: ${attempt.scores[item] ?? 'Unscored'}`).join('\n'),
      '## Next drill', attempt.nextDrill,
      `[Worked design](${question.reference})`,
    ].join('\n\n');
    download(new Blob([markdown], { type: 'text/markdown;charset=utf-8' }), `${basename}.md`);
  }

  return (
    <article className="min-w-0 space-y-4 rounded-lg border border-slate-300 bg-white p-4">
      <div>
        <h3 className="font-semibold">Attempt {attemptNumber}</h3>
        <p className="text-sm text-slate-600">{date.toLocaleString()} · {formatDuration(attempt.durationSeconds)} elapsed</p>
      </div>
      {preview && <img className="w-full rounded border object-contain" src={preview} alt={`${question.title} architecture diagram`} />}
      <section>
        <h4 className="font-semibold">Notes</h4>
        <p className="whitespace-pre-wrap break-words">{attempt.notes || 'No notes recorded.'}</p>
      </section>
      <dl className="space-y-1 text-sm">
        {rubric.map((item) => (
          <div className="flex justify-between gap-3" key={item}>
            <dt>{item}</dt>
            <dd>{attempt.scores[item] ?? 'Unscored'}</dd>
          </div>
        ))}
      </dl>
      {attempt.nextDrill && <section>
        <h4 className="font-semibold">Next drill</h4>
        <p className="whitespace-pre-wrap break-words">{attempt.nextDrill}</p>
      </section>}
      <div className="flex flex-wrap gap-4 text-sm">
        <button className="font-medium text-primary-700 underline" onClick={() => download(attempt.diagram, `${basename}.png`)}>Download PNG</button>
        <button className="font-medium text-primary-700 underline" onClick={exportNotes}>Download Markdown</button>
      </div>
    </article>
  );
}
