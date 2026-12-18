'use client';

import { buttonVariants } from 'fumadocs-ui/components/ui/button';
import { ArrowUp, LoaderCircle, Sparkles, Square, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import cnCopy from '../messages/cn.json';
import enCopy from '../messages/en.json';
import { streamAnswer } from '@/lib/ask-ai';
import type { Locale } from '@/lib/site';

type Turn = { query: string; answer: string };

const composerButton = buttonVariants({
  variant: 'primary',
  size: 'icon-xs',
  className: 'size-7 shrink-0 disabled:opacity-100!',
});

export function AskAiPanel({ locale, open, onClose }: { locale: Locale; open: boolean; onClose: () => void }) {
  const { assistant: copy } = locale === 'cn' ? cnCopy : enCopy;
  const labels = locale === 'cn'
    ? { send: '发送', stop: '停止生成', close: '关闭助手', waiting: '正在思考…' }
    : { send: 'Send', stop: 'Stop generating', close: 'Close assistant', waiting: 'Thinking…' };

  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const request = useRef<AbortController | null>(null);
  const session = useRef<string | null>(null);
  const transcript = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const waitingForAnswer = pending && !turns.at(-1)?.answer.trim();

  useEffect(() => () => request.current?.abort(), []);

  useEffect(() => {
    if (open) title.current?.focus();
  }, [open]);

  useEffect(() => {
    if (open && transcript.current) transcript.current.scrollTop = transcript.current.scrollHeight;
  }, [open, turns, suggestions, failed]);

  async function send(question: string) {
    const query = question.trim();
    if (!query || request.current) return;

    session.current ??= globalThis.crypto?.randomUUID?.() ?? String(Date.now()) + '-' + Math.random().toString(36).slice(2);
    const controller = new AbortController();
    request.current = controller;

    setTurns((current) => [...current, { query, answer: '' }]);
    setInput('');
    setSuggestions([]);
    setFailed(false);
    setPending(true);

    let answer = '';
    try {
      for await (const update of streamAnswer(query, session.current, controller)) {
        if (update.type === 'suggestions') {
          setSuggestions(update.data);
        } else {
          answer += update.data;
          const currentAnswer = answer;
          setTurns((current) => [...current.slice(0, -1), { query, answer: currentAnswer }]);
        }
      }
      if (!answer.trim()) setFailed(true);
    } catch {
      if (controller.signal.reason?.name !== 'AbortError') setFailed(true);
    } finally {
      request.current = null;
      setPending(false);
    }
  }

  return (
    <section
      className="flex min-h-0 flex-1 flex-col text-sm"
      aria-label={copy.title}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !event.nativeEvent.isComposing) {
          event.stopPropagation();
          onClose();
        }
      }}
    >
      <header className="flex items-center justify-between gap-2 px-4 py-3">
        <h2 ref={title} tabIndex={-1} className="flex items-center gap-2 font-semibold outline-none">
          <Sparkles aria-hidden className="size-4 text-fd-primary" />
          {copy.title}
        </h2>
        <button type="button" className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })} onClick={onClose} aria-label={labels.close}>
          <X aria-hidden />
        </button>
      </header>
      <div ref={transcript} className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4">
        <p>{copy.welcome}</p>
        {turns.map(({ query, answer }, index) => (
          <div key={index} className="space-y-3">
            <p className="ms-auto w-fit max-w-[90%] rounded-xl bg-fd-primary/10 px-3 py-2 whitespace-pre-wrap wrap-anywhere">
              {query}
            </p>
            {answer.trim() && (
              <div className="prose max-w-none text-sm wrap-anywhere">
                <Markdown remarkPlugins={[remarkGfm]} skipHtml disallowedElements={['img']}>{answer}</Markdown>
              </div>
            )}
          </div>
        ))}
        <div role="status" className={waitingForAnswer ? 'flex items-center gap-2 text-fd-muted-foreground' : 'sr-only'}>
          {waitingForAnswer && (
            <>
              <LoaderCircle aria-hidden className="size-4 shrink-0 text-fd-primary motion-safe:animate-spin" />
              {labels.waiting}
            </>
          )}
        </div>
        {failed && <p role="alert" className="text-fd-muted-foreground">{copy.systemError}</p>}
        {!pending && !failed && suggestions.length > 0 && (
          <div>
            <h3 className="mb-2 text-xs font-medium text-fd-muted-foreground">{copy.suggestions}</h3>
            <ul className="flex flex-wrap gap-2">
              {suggestions.map((suggestion, index) => (
                <li key={index} className="max-w-full">
                  <button
                    type="button"
                    className="max-w-full rounded-lg border border-fd-border bg-fd-secondary px-2.5 py-1.5 text-start text-xs leading-5 wrap-anywhere text-fd-secondary-foreground hover:border-fd-primary/35 hover:text-fd-primary focus-visible:outline-2 focus-visible:outline-fd-ring"
                    onClick={() => void send(suggestion)}
                  >
                    {suggestion}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <form
        className="mx-3 mt-2 mb-3 flex shrink-0 items-end gap-2 rounded-lg border border-fd-border bg-fd-background p-1.5 shadow-xs focus-within:border-fd-ring/45 focus-within:ring-4 focus-within:ring-fd-ring/10"
        onSubmit={(event) => {
          event.preventDefault();
          void send(input);
        }}
      >
        <textarea
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }}
          rows={1}
          placeholder={copy.inputPlaceholder}
          aria-label={copy.inputPlaceholder}
          className="field-sizing-content min-h-7 max-h-[6lh] min-w-0 flex-1 resize-none overflow-y-auto bg-transparent py-1 ps-1.5 text-base leading-5 outline-hidden placeholder:text-fd-muted-foreground md:text-sm"
        />
        {pending ? (
          <button type="button" aria-label={labels.stop} className={composerButton} onClick={() => request.current?.abort()}>
            <Square aria-hidden className="size-3! fill-current" />
          </button>
        ) : (
          <button type="submit" aria-label={labels.send} className={composerButton} disabled={!input.trim()}>
            <ArrowUp aria-hidden />
          </button>
        )}
      </form>
    </section>
  );
}
