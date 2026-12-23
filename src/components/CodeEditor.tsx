import React, { useMemo, useRef } from 'react';
import hljs from 'highlight.js/lib/core';
import javascript from 'highlight.js/lib/languages/javascript';
import typescript from 'highlight.js/lib/languages/typescript';
import xml from 'highlight.js/lib/languages/xml';
import css from 'highlight.js/lib/languages/css';
import json from 'highlight.js/lib/languages/json';
import python from 'highlight.js/lib/languages/python';
import sql from 'highlight.js/lib/languages/sql';
import bash from 'highlight.js/lib/languages/bash';
import markdown from 'highlight.js/lib/languages/markdown';

hljs.registerLanguage('javascript', javascript);
hljs.registerLanguage('typescript', typescript);
hljs.registerLanguage('xml', xml);
hljs.registerLanguage('html', xml);
hljs.registerLanguage('svg', xml);
hljs.registerLanguage('css', css);
hljs.registerLanguage('json', json);
hljs.registerLanguage('python', python);
hljs.registerLanguage('sql', sql);
hljs.registerLanguage('bash', bash);
hljs.registerLanguage('markdown', markdown);

export function normalizeHljsLang(lang: string): string | null {
  const key = (lang || '').toLowerCase();
  const map: Record<string, string> = {
    js: 'javascript',
    jsx: 'javascript',
    javascript: 'javascript',
    ts: 'typescript',
    tsx: 'typescript',
    typescript: 'typescript',
    html: 'html',
    htm: 'html',
    xml: 'xml',
    svg: 'svg',
    css: 'css',
    json: 'json',
    py: 'python',
    python: 'python',
    sql: 'sql',
    sh: 'bash',
    bash: 'bash',
    md: 'markdown',
    markdown: 'markdown',
  };
  return map[key] || null;
}

export function highlightCode(code: string, language: string): string {
  const targetLang = normalizeHljsLang(language);
  try {
    if (targetLang && hljs.getLanguage(targetLang)) {
      return hljs.highlight(code, { language: targetLang }).value;
    }
    return hljs.highlightAuto(code).value;
  } catch {
    return code
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }
}

interface CodeEditorProps {
  value: string;
  language: string;
  fontSize: number;
  tabSize: number;
  wordWrap: boolean;
  onChange: (value: string) => void;
  onRunShortcut: () => void;
}

export function CodeEditor({
  value,
  language,
  fontSize,
  tabSize,
  wordWrap,
  onChange,
  onRunShortcut,
}: CodeEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const preRef = useRef<HTMLPreElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);

  const lineCount = value.split('\n').length;
  const highlightedHtml = useMemo(() => {
    const html = highlightCode(value, language);
    // Keep trailing empty line height matched with textarea
    return value.endsWith('\n') ? `${html}\n ` : html;
  }, [value, language]);

  const syncScroll = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    if (preRef.current) {
      preRef.current.scrollTop = ta.scrollTop;
      preRef.current.scrollLeft = ta.scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = ta.scrollTop;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      onRunShortcut();
      return;
    }

    if (e.key === 'Tab') {
      e.preventDefault();
      const ta = e.currentTarget;
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const indent = ' '.repeat(tabSize);
      const nextValue = value.slice(0, start) + indent + value.slice(end);
      onChange(nextValue);
      window.requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = start + indent.length;
          textareaRef.current.selectionEnd = start + indent.length;
        }
      });
    }
  };

  const sharedMetrics: React.CSSProperties = {
    fontSize: `${fontSize}px`,
    lineHeight: 1.65,
    tabSize,
  };

  const wrapClass = wordWrap ? 'whitespace-pre-wrap break-words' : 'whitespace-pre';

  return (
    <div className="relative flex flex-1 min-h-0 min-w-0 overflow-hidden bg-white dark:bg-slate-950">
      {/* Line number gutter */}
      <div
        ref={gutterRef}
        aria-hidden="true"
        style={sharedMetrics}
        className="w-12 shrink-0 select-none overflow-hidden border-r border-slate-200 dark:border-slate-800/80 bg-neutral-50 dark:bg-slate-950 py-4 pr-3 text-right font-mono text-slate-400 dark:text-slate-600 tabular-nums"
      >
        {Array.from({ length: lineCount }, (_, i) => (
          <div key={i}>{i + 1}</div>
        ))}
      </div>

      {/* Layered syntax-highlighted pre + transparent editable textarea */}
      <div className="relative flex-1 min-w-0 min-h-0 overflow-hidden">
        <pre
          ref={preRef}
          aria-hidden="true"
          style={sharedMetrics}
          className={`hljs pointer-events-none absolute inset-0 m-0 overflow-hidden p-4 font-mono ${wrapClass}`}
        >
          <code dangerouslySetInnerHTML={{ __html: highlightedHtml }} />
        </pre>
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onScroll={syncScroll}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          style={sharedMetrics}
          className={`absolute inset-0 h-full w-full resize-none overflow-auto bg-transparent p-4 font-mono text-transparent caret-slate-900 dark:caret-cyan-300 selection:bg-cyan-500/25 focus:outline-none ${wrapClass}`}
        />
      </div>
    </div>
  );
}
