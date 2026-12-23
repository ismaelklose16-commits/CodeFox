import React, { useState } from 'react';
import { AlertCircle, ExternalLink, Loader2, Search } from 'lucide-react';
import type { LanguageCode, Translations } from '../i18n';

interface SearchPanelProps {
  t: Translations;
  uiLanguage: LanguageCode;
}

interface SourceItem {
  url: string;
  title?: string;
}

export function SearchPanel({ t, uiLanguage }: SearchPanelProps) {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [answer, setAnswer] = useState('');
  const [sources, setSources] = useState<SourceItem[]>([]);
  const [queries, setQueries] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const runSearch = async (inputQuery: string) => {
    const trimmed = inputQuery.trim();
    if (!trimmed || loading) return;

    setLoading(true);
    setError(null);
    setAnswer('');
    setSources([]);
    setQueries([]);

    try {
      const response = await fetch('/api/ai/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: trimmed, uiLanguage }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Search failed.');
      }

      setAnswer(data.answer || '');
      setSources(Array.isArray(data.sources) ? data.sources : []);
      setQueries(Array.isArray(data.queries) ? data.queries : []);
    } catch (err: any) {
      setError(err.message || 'Unable to run web search.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runSearch(query);
  };

  return (
    <div className="flex-1 overflow-y-auto bg-neutral-50 dark:bg-slate-950 p-6 md:p-10">
      <div className="max-w-4xl mx-auto space-y-8">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {t.search.title}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            {t.search.subtitle}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.search.placeholder}
            className="flex-1 rounded-lg border border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500"
          />
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-cyan-600 px-5 py-3 text-sm font-medium text-white hover:bg-cyan-500 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            {loading ? t.search.searching : t.search.button}
          </button>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {t.search.starters.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => {
                setQuery(item);
                runSearch(item);
              }}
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

        {answer && (
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 border-b border-slate-200 dark:border-slate-800 pb-3">
              {t.search.answerTitle}
            </h2>
            <div className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800 dark:text-slate-200">
              {answer}
            </div>

            {queries.length > 0 && (
              <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-2">
                <h3 className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {t.search.queriesTitle}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 font-mono">
                  {queries.join(' · ')}
                </p>
              </div>
            )}

            {sources.length > 0 && (
              <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-2.5">
                <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  {t.search.sourcesTitle}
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

        {!loading && !answer && !error && (
          <div className="rounded-lg border border-dashed border-slate-300 dark:border-slate-800 p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            {t.search.emptyHint}
          </div>
        )}
      </div>
    </div>
  );
}
