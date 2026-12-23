import React, { useState } from 'react';
import { History, RotateCcw, X } from 'lucide-react';

export interface FileVersion {
  id: string;
  timestamp: string;
  label: string;
  content: string;
}

interface HistoryModalProps {
  fileName: string;
  title: string;
  emptyLabel: string;
  restoreLabel: string;
  closeLabel: string;
  versions: FileVersion[];
  onRestore: (content: string) => void;
  onClose: () => void;
}

export function HistoryModal({
  fileName,
  title,
  emptyLabel,
  restoreLabel,
  closeLabel,
  versions,
  onRestore,
  onClose,
}: HistoryModalProps) {
  const [selectedId, setSelectedId] = useState<string>(versions[0]?.id || '');
  const selected = versions.find((v) => v.id === selectedId) || versions[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
      <div className="flex max-h-[84vh] w-full max-w-4xl flex-col rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xl">
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 px-5 py-3.5">
          <div className="flex items-center gap-2 min-w-0">
            <History className="h-4 w-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              {title}
            </h2>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate">
              {fileName}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            aria-label={closeLabel}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {versions.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            {emptyLabel}
          </div>
        ) : (
          <div className="flex flex-1 min-h-0 flex-col sm:flex-row overflow-hidden">
            <div className="w-full sm:w-64 shrink-0 overflow-y-auto border-b sm:border-b-0 sm:border-r border-slate-200 dark:border-slate-800 p-2 space-y-1">
              {versions.map((v) => {
                const active = selected?.id === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedId(v.id)}
                    className={`w-full rounded-md px-3 py-2 text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-cyan-50 dark:bg-cyan-950/50 text-cyan-900 dark:text-cyan-200'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="text-xs font-medium truncate">{v.label}</div>
                    <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      {v.timestamp}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-1 flex-col min-w-0 min-h-0 bg-neutral-50 dark:bg-slate-950">
              <pre className="flex-1 overflow-auto p-4 font-mono text-xs leading-relaxed text-slate-800 dark:text-slate-200">
                <code>{selected?.content || ''}</code>
              </pre>
              <div className="flex items-center justify-end gap-2 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {closeLabel}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (selected) onRestore(selected.content);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 px-4 py-2 text-xs font-medium text-white hover:bg-cyan-500 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {restoreLabel}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
