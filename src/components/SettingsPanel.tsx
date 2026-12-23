import React from 'react';
import { Moon, RotateCcw, Sun } from 'lucide-react';
import { SUPPORTED_LANGUAGES, type LanguageCode, type Translations } from '../i18n';

export interface AppSettings {
  language: LanguageCode;
  theme: 'dark' | 'light';
  fontSize: number;
  wordWrap: boolean;
  tabSize: 2 | 4;
  defaultSearchGrounding: boolean;
}

interface SettingsPanelProps {
  t: Translations;
  settings: AppSettings;
  onUpdate: (partial: Partial<AppSettings>) => void;
  onReset: () => void;
}

export function SettingsPanel({ t, settings, onUpdate, onReset }: SettingsPanelProps) {
  return (
    <div className="flex-1 overflow-y-auto bg-neutral-50 dark:bg-slate-950 p-6 md:p-10">
      <div className="max-w-3xl mx-auto space-y-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              {t.settings.title}
            </h1>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              {t.settings.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {t.actions.resetDefaults}
          </button>
        </div>

        {/* Language Settings */}
        <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {t.settings.languageSection}
            </h2>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              {t.settings.languageDescription}
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {SUPPORTED_LANGUAGES.map((lang) => {
              const active = settings.language === lang.code;
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => onUpdate({ language: lang.code })}
                  className={`rounded-lg border px-4 py-3 text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-cyan-600 bg-cyan-50 dark:bg-cyan-950/50 text-cyan-900 dark:text-cyan-200'
                      : 'border-slate-200 dark:border-slate-800 bg-neutral-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 hover:border-slate-400 dark:hover:border-slate-600'
                  }`}
                >
                  <div className="text-sm font-medium">{lang.nativeName}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {lang.englishName}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Appearance Settings */}
        <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {t.settings.appearanceSection}
          </h2>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <span className="text-sm text-slate-700 dark:text-slate-300">
              {t.settings.themeLabel}
            </span>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => onUpdate({ theme: 'dark' })}
                className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  settings.theme === 'dark'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Moon className="h-3.5 w-3.5" />
                {t.settings.themeDark}
              </button>
              <button
                type="button"
                onClick={() => onUpdate({ theme: 'light' })}
                className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  settings.theme === 'light'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
                {t.settings.themeLight}
              </button>
            </div>
          </div>
        </section>

        {/* Editor Settings */}
        <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {t.settings.editorSection}
          </h2>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <label htmlFor="editor-font-size" className="text-sm text-slate-700 dark:text-slate-300">
              {t.settings.fontSizeLabel}
            </label>
            <div className="flex items-center gap-3">
              <input
                id="editor-font-size"
                type="range"
                min={11}
                max={20}
                value={settings.fontSize}
                onChange={(e) => onUpdate({ fontSize: Number(e.target.value) })}
                className="w-36 accent-cyan-600"
              />
              <span className="w-12 text-right text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400">
                {settings.fontSize}px
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 dark:border-slate-800 pt-4">
            <span className="text-sm text-slate-700 dark:text-slate-300">
              {t.settings.tabSizeLabel}
            </span>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => onUpdate({ tabSize: 2 })}
                className={`rounded-md px-3.5 py-1.5 text-xs font-mono font-medium transition-colors cursor-pointer ${
                  settings.tabSize === 2
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                2
              </button>
              <button
                type="button"
                onClick={() => onUpdate({ tabSize: 4 })}
                className={`rounded-md px-3.5 py-1.5 text-xs font-mono font-medium transition-colors cursor-pointer ${
                  settings.tabSize === 4
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                4
              </button>
            </div>
          </div>

          <label className="flex items-center justify-between gap-4 border-t border-slate-100 dark:border-slate-800 pt-4 cursor-pointer select-none">
            <span className="text-sm text-slate-700 dark:text-slate-300">
              {t.settings.wordWrapLabel}
            </span>
            <input
              type="checkbox"
              checked={settings.wordWrap}
              onChange={(e) => onUpdate({ wordWrap: e.target.checked })}
              className="h-4 w-4 accent-cyan-600"
            />
          </label>
        </section>

        {/* AI Settings */}
        <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {t.settings.aiSection}
          </h2>
          <label className="flex items-start justify-between gap-4 cursor-pointer select-none">
            <div className="space-y-1">
              <div className="text-sm text-slate-700 dark:text-slate-300">
                {t.settings.defaultSearchGroundingLabel}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {t.settings.defaultSearchGroundingDesc}
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.defaultSearchGrounding}
              onChange={(e) => onUpdate({ defaultSearchGrounding: e.target.checked })}
              className="h-4 w-4 mt-1 shrink-0 accent-cyan-600"
            />
          </label>
        </section>

        <p className="text-xs text-slate-500 dark:text-slate-400">{t.settings.savedNotice}</p>
      </div>
    </div>
  );
}
