import { useEffect, useRef, useState } from 'react';
import { ArrowUp, Loader2, MessageSquare, Sparkles, Trash2, X } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { assistantModels, defaultAssistantModel } from '@/config/assistantModels';
import { interviewTopics, type InterviewTopic } from '@/data/interviewTopics';
import { chatService, type ChatMessage } from '@/services/chatService';
import { getDesignReply, type AssistantAction, type ConversationMode } from '@/services/designAssistant';
import { useAuthStore } from '@/store/authStore';
import { useCanvasStore } from '@/store/canvasStore';
import { useDesignStore } from '@/store/designStore';

interface ChatPanelProps {
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  selectedTopic: InterviewTopic | null;
  boardReady: boolean;
  saveNewDesign: () => Promise<string | undefined>;
}

const modeLabels = { practice: 'Practice', interview: 'Interview' } as const;
const iconButton = 'rounded-md p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white';

export function ChatPanel({ open, onOpen, onClose, selectedTopic, boardReady, saveNewDesign }: ChatPanelProps) {
  const user = useAuthStore((state) => state.user);
  const designId = useDesignStore((state) => state.currentDesign?.id);
  const hasContent = useCanvasStore((state) => state.elements.some(({ type }) => type !== 'connector'));
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadedDesign, setLoadedDesign] = useState<string>();
  const [loadFailed, setLoadFailed] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [mode, setMode] = useState<ConversationMode>('practice');
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const request = useRef<AbortController | null>(null);
  const transcript = useRef<HTMLDivElement>(null);
  const userId = user?.uid;
  const apiKey = user?.llmApiKey?.trim();
  const model = user?.llmModel || defaultAssistantModel;
  const modelName = assistantModels.find(({ id }) => id === model)?.name ?? model;
  const lastTopicId = messages[messages.length - 1]?.topicId;
  const topic = selectedTopic ?? interviewTopics.find(({ id }) => id === lastTopicId);
  const history = messages.filter((entry) => entry.topicId === topic?.id && (mode === 'practice' || entry.mode !== 'practice'));
  const started = history.some(({ mode: savedMode }) => savedMode === 'interview');
  const ready = Boolean(boardReady && (!designId || loadedDesign === designId) && apiKey && !loadFailed && !busy);

  useEffect(() => {
    if (!open || !userId || !designId || loadedDesign === designId) return;
    let active = true;
    chatService.getMessagesForDesign(userId, designId).then((saved) => {
      if (!active) return;
      setMessages(saved);
      setLoadedDesign(designId);
    }).catch(() => { if (active) setLoadFailed(true); });
    return () => { active = false; };
  }, [open, userId, designId, loadedDesign, loadAttempt]);

  useEffect(() => () => request.current?.abort(), []);

  useEffect(() => {
    const list = transcript.current;
    if (open && list) list.scrollTop = list.scrollHeight;
  }, [open, messages, busy]);

  async function send(action: AssistantAction, message: string) {
    if (!ready || request.current || !userId || !apiKey || !message) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setError('');
    try {
      const savedId = designId ?? await saveNewDesign();
      if (controller.signal.aborted) return;
      if (!savedId) throw new Error('Could not save the design. Try again.');
      setLoadedDesign(savedId);
      const reply = await getDesignReply({
        apiKey, model, mode, action, topic, message, history,
        elements: useCanvasStore.getState().elements,
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      const turn = await chatService.saveTurn({ userId, designId: savedId, topicId: topic?.id, mode, message, reply })
        .catch(() => { throw new Error('Could not save the new exchange. Try again.'); });
      if (controller.signal.aborted) return;
      setMessages((previous) => [...previous, ...turn]);
      if (action === 'chat') setInput('');
    } catch (failure) {
      if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : 'Could not get an AI response. Try again.');
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  async function clear() {
    if (!userId || !designId || busy || !window.confirm('Clear the saved conversation for this design?')) return;
    setBusy(true);
    setError('');
    try {
      await chatService.deleteMessagesForDesign(userId, designId);
      setMessages([]);
    } catch {
      setError('Could not clear the conversation. Try again.');
    } finally {
      setBusy(false);
    }
  }

  const action = mode === 'practice' ? 'Review design' : started ? 'Evaluate interview' : 'Start interview';
  const canUseAction = mode === 'practice' ? hasContent : started || Boolean(topic);

  if (!open) return (
    <div className="flex shrink-0 justify-end border-t border-slate-200 bg-white px-3 py-1.5 dark:border-slate-700 dark:bg-slate-900">
      <button type="button" onClick={onOpen} className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-primary-700 hover:bg-primary-50 dark:text-primary-300 dark:hover:bg-slate-800">
        <Sparkles aria-hidden="true" className="h-4 w-4" /> Show AI Assistant
      </button>
    </div>
  );

  return (
    <aside aria-label="AI Assistant" className="flex h-[min(48dvh,30rem)] min-h-0 shrink-0 flex-col border-t border-slate-200 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 xl:h-auto xl:w-[23rem] xl:border-l xl:border-t-0">
      <div className="flex shrink-0 items-center gap-2 px-4 py-2.5">
        <Sparkles aria-hidden="true" className="h-4 w-4 shrink-0 text-primary-600 dark:text-primary-300" />
        <h2 className="flex-1 text-sm font-semibold">AI Assistant</h2>
        <span className="truncate text-xs text-slate-500 dark:text-slate-400" title={modelName}>{modelName}</span>
        {messages.length > 0 && <button type="button" aria-label="Clear conversation" title="Clear conversation" className={iconButton} disabled={busy} onClick={() => void clear()}><Trash2 className="h-4 w-4" /></button>}
        <button type="button" aria-label="Hide AI Assistant" title="Hide AI Assistant" className={iconButton} onClick={onClose}><X className="h-4 w-4" /></button>
      </div>
      <div className="flex shrink-0 gap-1 px-4 pb-2" aria-label="Assistant mode" role="group">
        {(Object.keys(modeLabels) as ConversationMode[]).map((value) => (
          <button key={value} type="button" aria-pressed={mode === value} disabled={busy} onClick={() => { setMode(value); setError(''); }}
            className={`flex-1 rounded-md px-3 py-1.5 text-xs font-medium ${mode === value ? 'bg-primary-50 text-primary-800 dark:bg-primary-900 dark:text-primary-100' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'}`}>
            {modeLabels[value]}
          </button>
        ))}
      </div>
      {topic && <p className="shrink-0 truncate px-4 pb-2 text-xs font-medium text-slate-600 dark:text-slate-300" title={topic.title}>{topic.title}</p>}
      <div ref={transcript} role="log" aria-label="Conversation" className="min-h-0 flex-1 space-y-4 overflow-y-auto border-y border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-950/40">
        {loadFailed ? <p className="text-sm">Could not load the conversation. <button type="button" className="font-semibold text-primary-700 underline dark:text-primary-300" onClick={() => { setLoadFailed(false); setLoadAttempt((value) => value + 1); }}>Retry</button></p>
          : designId && loadedDesign !== designId ? <p className="text-sm text-slate-500 dark:text-slate-400">Loading conversation…</p>
          : messages.length === 0 && <div className="flex h-full flex-col justify-center gap-2 text-sm text-slate-600 dark:text-slate-300">
            <MessageSquare aria-hidden="true" className="h-5 w-5 text-primary-600 dark:text-primary-300" />
            <p>{mode === 'practice' ? 'Ask about a trade-off or get feedback on the components, connections, and notes on your board.' : topic ? 'Start the interview when you’re ready. You’ll get one question at a time.' : 'Choose a topic from the Interview tab to start.'}</p>
          </div>}
        {messages.map((entry) => <article key={entry.id} className={`min-w-0 text-sm ${entry.role === 'user' ? 'ml-8 rounded-xl bg-primary-50 px-3 py-2 dark:bg-primary-950' : ''}`}>
          <p className="mb-1 text-xs font-semibold text-slate-500 dark:text-slate-400">{entry.role === 'user' ? 'You' : entry.mode ? modeLabels[entry.mode] : 'Assistant'}</p>
          {entry.role === 'user' ? <p className="whitespace-pre-wrap break-words">{entry.content}</p> :
            <div className="break-words leading-relaxed [&_a]:text-primary-700 [&_a]:underline dark:[&_a]:text-primary-300 [&_h2]:font-semibold [&_h3]:font-semibold [&_li]:ml-5 [&_ol]:list-decimal [&_p+p]:mt-2 [&_pre]:overflow-x-auto [&_ul]:list-disc [&>*+*]:mt-2">
              <ReactMarkdown skipHtml>{entry.content}</ReactMarkdown>
            </div>}
        </article>)}
        {busy && <div role="status" className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400"><Loader2 aria-hidden="true" className="h-4 w-4 motion-safe:animate-spin" /> Working…</div>}
      </div>
      <form className="shrink-0 space-y-2 px-4 py-2.5" onSubmit={(event) => { event.preventDefault(); void send('chat', input.trim()); }}>
        {!apiKey && <p className="text-xs text-slate-600 dark:text-slate-300">Add your OpenAI API key in Workspace → Settings.</p>}
        {error && <p role="alert" className="text-xs text-red-700 dark:text-red-300">{error}</p>}
        <button type="button" disabled={!ready || !canUseAction}
          className="flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-primary-800 hover:bg-primary-50 disabled:opacity-45 dark:border-slate-700 dark:text-primary-300 dark:hover:bg-slate-800"
          onClick={() => void send(mode === 'interview' && !started ? 'start' : 'review', action)}>
          <Sparkles aria-hidden="true" className="h-3.5 w-3.5" /> {action}
        </button>
        <div className="flex items-end gap-2">
          <textarea aria-label="Message to assistant" rows={2} value={input} disabled={!ready} onChange={(event) => setInput(event.target.value)}
            placeholder={mode === 'practice' ? 'Ask about your design…' : 'Respond to the interviewer…'}
            onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); void send('chat', input.trim()); } }}
            className="min-w-0 flex-1 resize-none rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary-500 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950" />
          <button type="submit" aria-label="Send message" disabled={!ready || !input.trim()} className="rounded-lg bg-primary-700 p-2.5 text-white hover:bg-primary-800 disabled:opacity-40 dark:bg-primary-600"><ArrowUp className="h-4 w-4" /></button>
        </div>
      </form>
    </aside>
  );
}
