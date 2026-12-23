import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, FileDown, Loader2, Search, AlertCircle } from 'lucide-react';
import type { LanguageCode, Translations } from '../i18n';

interface ResearchPanelProps {
  t: Translations;
  uiLanguage: LanguageCode;
  onSaveMarkdown: (filename: string, content: string) => void;
}

interface SourceItem {
  url: string;
  title?: string;
}

interface OutputImage {
  data: string;
  mimeType: string;
}

export function ResearchPanel({ t, uiLanguage, onSaveMarkdown }: ResearchPanelProps) {
  const [prompt, setPrompt] = useState('');
  const [enableVisualization, setEnableVisualization] = useState(false);
  const [interactionId, setInteractionId] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'in_progress' | 'completed' | 'failed'>('idle');
  const [thoughts, setThoughts] = useState<string[]>([]);
  const [queries, setQueries] = useState<string[]>([]);
  const [sources, setSources] = useState<SourceItem[]>([]);
  const [report, setReport] = useState('');
  const [images, setImages] = useState<OutputImage[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const pollTimerRef = useRef<number | null>(null);
  const clockTimerRef = useRef<number | null>(null);

  const stopTimers = () => {
    if (pollTimerRef.current !== null) {
      window.clearTimeout(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    if (clockTimerRef.current !== null) {
      window.clearInterval(clockTimerRef.current);
      clockTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => stopTimers();
  }, []);

  const pollStatus = async (id: string) => {
    try {
      const response = await fetch(`/api/research/${encodeURIComponent(id)}`);
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to poll research status');
      }

      if (Array.isArray(data.thoughts)) setThoughts(data.thoughts);
      if (Array.isArray(data.queries)) setQueries(data.queries);
      if (Array.isArray(data.sources)) setSources(data.sources);
      if (typeof data.report === 'string' && data.report) setReport(data.report);
      if (Array.isArray(data.images)) setImages(data.images);

      if (data.status === 'completed') {
        setStatus('completed');
        stopTimers();
      } else if (data.status === 'failed') {
        setStatus('failed');
        setError(data.error || 'Research failed.');
        stopTimers();
      } else {
        pollTimerRef.current = window.setTimeout(() => pollStatus(id), 4000);
      }
    } catch (err: any) {
      setStatus('failed');
      setError(err.message || 'Unable to check research status.');
      stopTimers();
    }
  };

  const handleStartResearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || status === 'in_progress') return;

    stopTimers();
    setError(null);
    setThoughts([]);
    setQueries([]);
    setSources([]);
    setReport('');
    setImages([]);
    setElapsedSeconds(0);
    setStatus('in_progress');

    clockTimerRef.current = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);

    try {
      const response = await fetch('/api/research/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: prompt.trim(),
          uiLanguage,
          enableVisualization,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to start deep research.');
      }

      setInteractionId(data.interactionId);
      pollTimerRef.current = window.setTimeout(() => pollStatus(data.interactionId), 3000);
    } catch (err: any) {
      stopTimers();
      setStatus('failed');
      setError(err.message || 'Deep research request failed.');
    }
  };

  const handleSave = () => {
    if (!report) return;
    const sourcesSection =
      sources.length > 0
        ? `\n\n## ${t.research.sourcesTitle}\n${sources.map((s) => `- [${s.title || s.url}](${s.url})`).join('\n')}`
        : '';
    const slug = prompt
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 32);
    onSaveMarkdown(`research-${slug || 'report'}.md`, `# ${prompt.trim()}\n\n${report}${sourcesSection}\n`);
  };

  const isRunning = status === 'in_progress';

  return (
    <div className="flex-1 overflow-y-auto bg-neutral-50 dark:bg-slate-950 p-6 md:p-10">
      <div className="max-w-4xl mx-auto space-y-8">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {t.research.title}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            {t.research.subtitle}
          </p>
        </div>

        <form onSubmit={handleStartResearch} className="space-y-4">
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={t.research.placeholder}
            rows={4}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500"
          />

          <div className="flex flex-wrap items-center justify-between gap-4">
            <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={enableVisualization}
                onChange={(e) => setEnableVisualization(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 dark:border-slate-700 accent-cyan-600"
              />
              {t.research.visualizationLabel}
            </label>

            <button
              type="submit"
              disabled={isRunning || !prompt.trim()}
              className="inline-flex items-center gap-2 rounded-lg bg-cyan-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-cyan-500 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isRunning ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              {isRunning ? t.research.running : t.research.startButton}
            </button>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">{t.research.paidNotice}</p>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {t.research.starters.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setPrompt(item)}
              className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 text-left text-xs text-slate-700 dark:text-slate-300 hover:border-cyan-500 transition-colors cursor-pointer"
            >
              {item}
            </button>
          ))}
        </div>

        {error && (
          <div className="flex items-start gap-3 rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 p-4 text-sm text-rose-800 dark:text-rose-200">
            <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-medium">{t.chat.errorPrefix}</p>
              <p className="text-xs opacity-90 break-words">{error}</p>
            </div>
          </div>
        )}

        {(isRunning || thoughts.length > 0 || queries.length > 0) && (
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                {isRunning && <Loader2 className="h-4 w-4 animate-spin text-cyan-600 dark:text-cyan-400" />}
                {t.research.progressTitle}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                {elapsedSeconds}s{interactionId ? ` · ${interactionId.slice(0, 12)}` : ''}
              </div>
            </div>

            {queries.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {t.research.queriesTitle}
                </h3>
                <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                  {queries.map((q) => (
                    <li key={q} className="truncate font-mono">
                      · {q}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {thoughts.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {t.research.thoughtsTitle}
                </h3>
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {thoughts.map((step, index) => (
                    <p
                      key={index}
                      className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 border-b border-slate-100 dark:border-slate-800/70 pb-2 last:border-b-0"
                    >
                      {step}
                    </p>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {report && (
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6">
            <div className="flex items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {t.research.reportTitle}
              </h2>
              <button
                type="button"
                onClick={handleSave}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <FileDown className="h-3.5 w-3.5" />
                {t.research.saveReport}
              </button>
            </div>

            <div className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800 dark:text-slate-200">
              {report}
            </div>

            {images.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                {images.map((img, i) => (
                  <img
                    key={i}
                    src={`data:${img.mimeType};base64,${img.data}`}
                    alt={`Research visual ${i + 1}`}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-800 object-contain"
                  />
                ))}
              </div>
            )}

            {sources.length > 0 && (
              <div className="border-t border-slate-200 dark:border-slate-800 pt-5 space-y-3">
                <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  {t.research.sourcesTitle}
                </h3>
                <ul className="space-y-2">
                  {sources.map((src) => (
                    <li key={src.url} className="text-xs">
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-cyan-700 dark:text-cyan-400 hover:underline break-all"
                      >
                        <ExternalLink className="h-3 w-3 shrink-0" />
                        <span>{src.title || src.url}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {status === 'idle' && !report && !error && (
          <div className="rounded-lg border border-dashed border-slate-300 dark:border-slate-800 p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            {t.research.emptyHint}
          </div>
        )}
      </div>
    </div>
  );
}
