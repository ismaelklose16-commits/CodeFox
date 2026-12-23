import React, { useMemo } from 'react';
import { diffLines } from 'diff';
import { Check, X } from 'lucide-react';

interface DiffModalProps {
  fileName: string;
  title: string;
  originalCode: string;
  proposedCode: string;
  applyLabel: string;
  cancelLabel: string;
  noChangesLabel: string;
  onApply: () => void;
  onCancel: () => void;
}

export function DiffModal({
  fileName,
  title,
  originalCode,
  proposedCode,
  applyLabel,
  cancelLabel,
  noChangesLabel,
  onApply,
  onCancel,
}: DiffModalProps) {
  const { lines, addedCount, removedCount } = useMemo(() => {
    const parts = diffLines(originalCode, proposedCode);
    const out: Array<{ type: 'added' | 'removed' | 'same'; text: string; oldLine: number | null; newLine: number | null }> = [];
    let oldNum = 1;
    let newNum = 1;
    let added = 0;
    let removed = 0;

    for (const part of parts) {
      const split = part.value.split('\n');
      // Avoid phantom trailing empty line from split when string ends in \n
      if (split.length > 0 && split[split.length - 1] === '') {
        split.pop();
      }
      for (const line of split) {
        if (part.added) {
          out.push({ type: 'added', text: line, oldLine: null, newLine: newNum++ });
          added += 1;
        } else if (part.removed) {
          out.push({ type: 'removed', text: line, oldLine: oldNum++, newLine: null });
          removed += 1;
        } else {
          out.push({ type: 'same', text: line, oldLine: oldNum++, newLine: newNum++ });
        }
      }
    }

    return { lines: out, addedCount: added, removedCount: removed };
  }, [originalCode, proposedCode]);

  const hasChanges = addedCount > 0 || removedCount > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
      <div className="flex max-h-[86vh] w-full max-w-4xl flex-col rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 px-5 py-3.5">
          <div className="flex items-center gap-3 min-w-0">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              {title}
            </h2>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate">
              {fileName}
            </span>
            <span className="text-xs font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
              +{addedCount}
            </span>
            <span className="text-xs font-mono tabular-nums text-rose-700 dark:text-rose-400">
              -{removedCount}
            </span>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-1 rounded text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            aria-label={cancelLabel}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Diff Body */}
        <div className="flex-1 overflow-auto bg-neutral-50 dark:bg-slate-950 font-mono text-xs leading-relaxed">
          {!hasChanges ? (
            <div className="p-8 text-center text-sm font-sans text-slate-500 dark:text-slate-400">
              {noChangesLabel}
            </div>
          ) : (
            <table className="w-full border-collapse">
              <tbody>
                {lines.map((line, idx) => {
                  const rowClass =
                    line.type === 'added'
                      ? 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950/45 dark:text-emerald-200'
                      : line.type === 'removed'
                        ? 'bg-rose-50 text-rose-900 dark:bg-rose-950/45 dark:text-rose-200'
                        : 'text-slate-700 dark:text-slate-300';
                  const sign = line.type === 'added' ? '+' : line.type === 'removed' ? '-' : ' ';

                  return (
                    <tr key={idx} className={rowClass}>
                      <td className="w-10 select-none px-2 py-0.5 text-right text-[11px] text-slate-400 dark:text-slate-500 tabular-nums border-r border-slate-200/70 dark:border-slate-800/70">
                        {line.oldLine ?? ''}
                      </td>
                      <td className="w-10 select-none px-2 py-0.5 text-right text-[11px] text-slate-400 dark:text-slate-500 tabular-nums border-r border-slate-200/70 dark:border-slate-800/70">
                        {line.newLine ?? ''}
                      </td>
                      <td className="w-5 select-none px-1.5 py-0.5 text-center font-semibold">
                        {sign}
                      </td>
                      <td className="px-2 py-0.5 whitespace-pre">{line.text || ' '}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 dark:border-slate-800 px-5 py-3 bg-white dark:bg-slate-900">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={!hasChanges}
            onClick={onApply}
            className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 px-4 py-2 text-xs font-medium text-white hover:bg-cyan-500 disabled:opacity-50 cursor-pointer"
          >
            <Check className="h-3.5 w-3.5" />
            {applyLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
