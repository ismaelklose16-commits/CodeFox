import React, { useState } from 'react';
import { AlertCircle, ExternalLink, Loader2, LocateFixed, MapPin } from 'lucide-react';
import type { LanguageCode, Translations } from '../i18n';

interface MapsPanelProps {
  t: Translations;
  uiLanguage: LanguageCode;
}

interface PlaceItem {
  name?: string;
  url: string;
  reviewSnippets?: string[];
}

export function MapsPanel({ t, uiLanguage }: MapsPanelProps) {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [answer, setAnswer] = useState('');
  const [places, setPlaces] = useState<PlaceItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  const handleUseLocation = () => {
    if (!navigator.geolocation) {
      setError(t.maps.locationUnavailable);
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        });
        setLocating(false);
      },
      () => {
        setLocating(false);
        setError(t.maps.locationUnavailable);
      },
      { timeout: 8000 }
    );
  };

  const runMapsQuery = async (inputQuery: string) => {
    const trimmed = inputQuery.trim();
    if (!trimmed || loading) return;

    setLoading(true);
    setError(null);
    setAnswer('');
    setPlaces([]);

    try {
      const response = await fetch('/api/ai/maps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: trimmed,
          latitude: coords?.latitude,
          longitude: coords?.longitude,
          uiLanguage,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Maps query failed.');
      }

      setAnswer(data.answer || '');
      setPlaces(Array.isArray(data.places) ? data.places : []);
    } catch (err: any) {
      setError(err.message || 'Unable to fetch Google Maps data.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runMapsQuery(query);
  };

  return (
    <div className="flex-1 overflow-y-auto bg-neutral-50 dark:bg-slate-950 p-6 md:p-10">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              {t.maps.title}
            </h1>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              {t.maps.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={handleUseLocation}
            disabled={locating}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {locating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <LocateFixed className="h-3.5 w-3.5" />}
            {locating ? t.actions.locating : coords ? t.maps.locationReady : t.actions.useLocation}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.maps.placeholder}
            className="flex-1 rounded-lg border border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500"
          />
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-cyan-600 px-5 py-3 text-sm font-medium text-white hover:bg-cyan-500 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <MapPin className="h-4 w-4" />}
            {loading ? t.maps.searching : t.maps.button}
          </button>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {t.maps.starters.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => {
                setQuery(item);
                runMapsQuery(item);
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

        {(answer || places.length > 0) && (
          <div className="space-y-6">
            {answer && (
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 border-b border-slate-200 dark:border-slate-800 pb-3">
                  {t.maps.answerTitle}
                </h2>
                <div className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                  {answer}
                </div>
              </div>
            )}

            {places.length > 0 && (
              <div className="space-y-3">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {t.maps.placesTitle}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {places.map((place) => (
                    <div
                      key={place.url}
                      className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2.5 flex flex-col justify-between"
                    >
                      <div className="space-y-2">
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {place.name || place.url}
                        </h3>
                        {place.reviewSnippets && place.reviewSnippets.length > 0 && (
                          <div className="space-y-1.5">
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {t.maps.reviewsLabel}
                            </p>
                            {place.reviewSnippets.slice(0, 2).map((snippet, idx) => (
                              <p
                                key={idx}
                                className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed"
                              >
                                “{snippet}”
                              </p>
                            ))}
                          </div>
                        )}
                      </div>
                      <a
                        href={place.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-700 dark:text-cyan-400 hover:underline pt-1"
                      >
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                        {t.maps.openInMaps}
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {!loading && !answer && places.length === 0 && !error && (
          <div className="rounded-lg border border-dashed border-slate-300 dark:border-slate-800 p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            {t.maps.emptyHint}
          </div>
        )}
      </div>
    </div>
  );
}
