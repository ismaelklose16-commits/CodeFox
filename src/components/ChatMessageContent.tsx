import React, { useState } from 'react';
import { Check, Copy, FilePlus, Replace } from 'lucide-react';
import { highlightCode } from './CodeEditor';

interface ChatMessageContentProps {
  content: string;
  onApplyCode: (code: string, language: string) => void;
  onCreateFileFromCode: (code: string, language: string) => void;
  copyLabel: string;
  copiedLabel: string;
  applyLabel: string;
  newFileLabel: string;
}

type Segment =
  | { type: 'text'; value: string }
  | { type: 'code'; language: string; value: string; complete: boolean };

function parseSegments(raw: string): Segment[] {
  const segments: Segment[] = [];
  const regex = /```([a-zA-Z0-9_+-]*)\n?([\s\S]*?)```/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(raw)) !== null) {
    if (match.index > lastIndex) {
      const text = raw.slice(lastIndex, match.index).trim();
      if (text) {
        segments.push({ type: 'text', value: text });
      }
    }
    const language = (match[1] || 'text').toLowerCase();
    const code = match[2].replace(/\n$/, '');
    segments.push({ type: 'code', language, value: code, complete: true });
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < raw.length) {
    const tail = raw.slice(lastIndex);
    // Support in-flight streaming fenced code blocks cleanly
    const openMatch = tail.match(/```([a-zA-Z0-9_+-]*)\n?([\s\S]*)$/);
    if (openMatch && openMatch.index !== undefined) {
      const before = tail.slice(0, openMatch.index).trim();
      if (before) {
        segments.push({ type: 'text', value: before });
      }
      segments.push({
        type: 'code',
        language: (openMatch[1] || 'text').toLowerCase(),
        value: openMatch[2].replace(/\n$/, ''),
        complete: false,
      });
    } else if (tail.trim()) {
      segments.push({ type: 'text', value: tail.trim() });
    }
  }

  if (segments.length === 0 && raw.trim()) {
    segments.push({ type: 'text', value: raw.trim() });
  }

  return segments;
}

export function ChatMessageContent({
  content,
  onApplyCode,
  onCreateFileFromCode,
  copyLabel,
  copiedLabel,
  applyLabel,
  newFileLabel,
}: ChatMessageContentProps) {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const segments = parseSegments(content);

  const handleCopy = (code: string, idx: number) => {
    navigator.clipboard.writeText(code);
    setCopiedIndex(idx);
    window.setTimeout(() => setCopiedIndex(null), 1600);
  };

  return (
    <div className="space-y-2.5">
      {segments.map((seg, idx) => {
        if (seg.type === 'text') {
          return (
            <p key={idx} className="whitespace-pre-wrap break-words leading-relaxed">
              {seg.value}
            </p>
          );
        }

        const highlighted = highlightCode(seg.value, seg.language);

        return (
          <div
            key={idx}
            className="rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70">
              <span className="text-[11px] font-mono text-slate-600 dark:text-slate-300">
                {seg.language}
              </span>
              {seg.complete && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleCopy(seg.value, idx)}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                    title={copyLabel}
                  >
                    {copiedIndex === idx ? (
                      <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    <span>{copiedIndex === idx ? copiedLabel : copyLabel}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onApplyCode(seg.value, seg.language)}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-medium text-cyan-700 dark:text-cyan-400 hover:bg-cyan-50 dark:hover:bg-cyan-950/60 cursor-pointer"
                    title={applyLabel}
                  >
                    <Replace className="h-3 w-3" />
                    <span>{applyLabel}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onCreateFileFromCode(seg.value, seg.language)}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                    title={newFileLabel}
                  >
                    <FilePlus className="h-3 w-3" />
                  </button>
                </div>
              )}
            </div>
            <pre className="hljs m-0 p-3 overflow-x-auto text-[11px] font-mono leading-relaxed max-h-72">
              <code dangerouslySetInnerHTML={{ __html: highlighted }} />
            </pre>
          </div>
        );
      })}
    </div>
  );
}
