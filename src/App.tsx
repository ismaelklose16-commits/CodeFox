import React, { useEffect, useMemo, useRef, useState } from 'react';
import JSZip from 'jszip';
import {
  AlertCircle,
  Archive,
  Check,
  ChevronDown,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileCode,
  FilePlus,
  Globe,
  History,
  Loader2,
  MessageSquare,
  MessageSquarePlus,
  Monitor,
  Play,
  Plus,
  RotateCw,
  Send,
  Smartphone,
  Square,
  Tablet,
  Terminal,
  Trash2,
  Undo2,
  Upload,
  Wrench,
  X,
} from 'lucide-react';
import { TRANSLATIONS, type LanguageCode } from './i18n';
import { ResearchPanel } from './components/ResearchPanel';
import { SearchPanel } from './components/SearchPanel';
import { MapsPanel } from './components/MapsPanel';
import { VideoPanel } from './components/VideoPanel';
import { SettingsPanel, type AppSettings } from './components/SettingsPanel';
import { ChatMessageContent } from './components/ChatMessageContent';
import { CodeEditor } from './components/CodeEditor';
import { DiffModal } from './components/DiffModal';
import { HistoryModal, type FileVersion } from './components/HistoryModal';
import { GitHubPanel, type WorkspaceFileInput } from './components/GitHubPanel';

interface CodeFile {
  id: string;
  name: string;
  language: string;
  content: string;
}

interface SourceLink {
  url: string;
  title?: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  sources?: SourceLink[];
}

interface ChatThread {
  id: string;
  title: string;
  updatedAt: string;
  messages: ChatMessage[];
}

interface PendingDiff {
  fileId: string;
  fileName: string;
  original: string;
  proposed: string;
  label: string;
  isPreviewable: boolean;
}

interface LogEntry {
  time: string;
  level: 'info' | 'warn' | 'error';
  text: string;
}

type NavTab = 'workspace' | 'research' | 'search' | 'maps' | 'video' | 'github' | 'generator' | 'settings';
type PreviewDevice = 'desktop' | 'tablet' | 'mobile';

const DEFAULT_SETTINGS: AppSettings = {
  language: 'fr',
  theme: 'dark',
  fontSize: 13,
  wordWrap: false,
  tabSize: 2,
  defaultSearchGrounding: false,
};

const SETTINGS_STORAGE_KEY = 'codeflow_settings_v1';
const FILES_STORAGE_KEY = 'codeflow_files_v2';
const VERSIONS_STORAGE_KEY = 'codeflow_versions_v1';
const CHATS_STORAGE_KEY = 'codeflow_chats_v1';
const MAX_FILE_VERSIONS = 15;

const INITIAL_FILES: CodeFile[] = [
  {
    id: '1',
    name: 'index.html',
    language: 'html',
    content: `<!doctype html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Chrono</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: system-ui, -apple-system, sans-serif;
      background: #0b1120;
      color: #f8fafc;
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 24px;
    }
    .panel {
      width: 100%;
      max-width: 340px;
      padding: 28px;
      border-radius: 16px;
      background: #111827;
      border: 1px solid #1f2937;
      text-align: center;
    }
    h1 {
      font-size: 13px;
      font-weight: 500;
      color: #94a3b8;
      margin-bottom: 12px;
    }
    .display {
      font-family: ui-monospace, SFMono-Regular, monospace;
      font-size: 46px;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      letter-spacing: -0.02em;
      margin-bottom: 24px;
      color: #e2e8f0;
    }
    .actions {
      display: flex;
      gap: 10px;
    }
    button {
      flex: 1;
      border: 1px solid #334155;
      background: #1e293b;
      color: #f8fafc;
      font-size: 13px;
      font-weight: 500;
      padding: 10px 14px;
      border-radius: 10px;
      cursor: pointer;
      transition: background 150ms ease, border-color 150ms ease;
    }
    button:hover { background: #334155; }
    button.primary {
      background: #0891b2;
      border-color: #0891b2;
      color: #fff;
    }
    button.primary:hover { background: #06b6d4; }
  </style>
</head>
<body>
  <div class="panel">
    <h1>Chronomètre</h1>
    <div id="time" class="display">00:00.0</div>
    <div class="actions">
      <button id="toggle" class="primary">Démarrer</button>
      <button id="reset">Réinitialiser</button>
    </div>
  </div>
  <script>
    let elapsed = 0;
    let running = false;
    let startAt = 0;
    let raf = 0;
    const display = document.getElementById('time');
    const toggle = document.getElementById('toggle');

    function render(ms) {
      const totalSec = ms / 1000;
      const mins = Math.floor(totalSec / 60);
      const secs = Math.floor(totalSec % 60);
      const tenths = Math.floor((ms % 1000) / 100);
      display.textContent =
        String(mins).padStart(2, '0') + ':' +
        String(secs).padStart(2, '0') + '.' + tenths;
    }

    function tick(now) {
      if (!running) return;
      render(elapsed + (now - startAt));
      raf = requestAnimationFrame(tick);
    }

    toggle.addEventListener('click', () => {
      running = !running;
      if (running) {
        startAt = performance.now();
        toggle.textContent = 'Pause';
        console.log('Chronomètre démarré');
        raf = requestAnimationFrame(tick);
      } else {
        elapsed += performance.now() - startAt;
        cancelAnimationFrame(raf);
        toggle.textContent = 'Reprendre';
        console.log('Pause à', display.textContent);
      }
    });

    document.getElementById('reset').addEventListener('click', () => {
      running = false;
      cancelAnimationFrame(raf);
      elapsed = 0;
      render(0);
      toggle.textContent = 'Démarrer';
      console.log('Réinitialisé');
    });
  </script>
</body>
</html>`,
  },
  {
    id: '2',
    name: 'demo.js',
    language: 'javascript',
    content: `// Clique sur Exécuter (ou Ctrl/Cmd+Entrée) pour lancer ce script
function fibonacci(n) {
  const seq = [0, 1];
  for (let i = 2; i < n; i++) {
    seq.push(seq[i - 1] + seq[i - 2]);
  }
  return seq.slice(0, n);
}

const result = fibonacci(10);
console.log('Fibonacci (10):', result);
console.log('Somme:', result.reduce((a, b) => a + b, 0));`,
  },
  {
    id: '3',
    name: 'utils.ts',
    language: 'typescript',
    content: `export function formatCurrency(amount: number, locale = 'fr-FR', currency = 'EUR'): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
  }).format(amount);
}

export function debounce<T extends (...args: unknown[]) => unknown>(
  fn: T,
  waitMs: number
): (...args: Parameters<T>) => void {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  return (...args: Parameters<T>) => {
    if (timeoutId) clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), waitMs);
  };
}`,
  },
];

function inferLanguage(filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase() || '';
  const map: Record<string, string> = {
    ts: 'typescript',
    tsx: 'typescript',
    js: 'javascript',
    mjs: 'javascript',
    jsx: 'javascript',
    css: 'css',
    html: 'html',
    htm: 'html',
    svg: 'svg',
    json: 'json',
    py: 'python',
    md: 'markdown',
    sql: 'sql',
    sh: 'bash',
  };
  return map[ext] || 'plaintext';
}

function extensionForLanguage(lang: string): string {
  const key = lang.toLowerCase();
  const map: Record<string, string> = {
    html: 'html',
    htm: 'html',
    svg: 'svg',
    css: 'css',
    javascript: 'js',
    js: 'js',
    jsx: 'jsx',
    typescript: 'ts',
    ts: 'ts',
    tsx: 'tsx',
    python: 'py',
    py: 'py',
    json: 'json',
    markdown: 'md',
    md: 'md',
    sql: 'sql',
    bash: 'sh',
    sh: 'sh',
  };
  return map[key] || 'txt';
}

async function safeReadJson(response: Response): Promise<any> {
  const text = await response.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(
      response.ok
        ? 'Invalid JSON response from server.'
        : `Server error (${response.status}): ${text.slice(0, 180)}`
    );
  }
}

function loadSettings(): AppSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    const validLangs: LanguageCode[] = ['fr', 'en', 'es', 'de', 'pt', 'ja'];
    return {
      language: validLangs.includes(parsed.language) ? parsed.language : 'fr',
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      fontSize: typeof parsed.fontSize === 'number' ? Math.min(20, Math.max(11, parsed.fontSize)) : 13,
      wordWrap: Boolean(parsed.wordWrap),
      tabSize: parsed.tabSize === 4 ? 4 : 2,
      defaultSearchGrounding: Boolean(parsed.defaultSearchGrounding),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadFiles(): CodeFile[] {
  try {
    const raw = window.localStorage.getItem(FILES_STORAGE_KEY);
    if (!raw) return INITIAL_FILES;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0 && parsed[0]?.id && parsed[0]?.name) {
      return parsed;
    }
    return INITIAL_FILES;
  } catch {
    return INITIAL_FILES;
  }
}

function loadVersions(): Record<string, FileVersion[]> {
  try {
    const raw = window.localStorage.getItem(VERSIONS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function makeEmptyThread(): ChatThread {
  return {
    id: `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: '',
    updatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    messages: [],
  };
}

function loadThreads(): ChatThread[] {
  try {
    const raw = window.localStorage.getItem(CHATS_STORAGE_KEY);
    if (!raw) return [makeEmptyThread()];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0 && parsed[0]?.id) {
      return parsed;
    }
    return [makeEmptyThread()];
  } catch {
    return [makeEmptyThread()];
  }
}

const TEXT_EXTENSIONS = new Set([
  'html',
  'htm',
  'css',
  'js',
  'mjs',
  'cjs',
  'jsx',
  'ts',
  'tsx',
  'json',
  'py',
  'md',
  'sql',
  'sh',
  'svg',
  'txt',
  'xml',
  'yaml',
  'yml',
  'toml',
  'env',
]);

function isImportableTextFile(path: string): boolean {
  const lower = path.toLowerCase();
  if (
    lower.includes('node_modules/') ||
    lower.includes('.git/') ||
    lower.includes('__macosx/') ||
    lower.endsWith('.ds_store')
  ) {
    return false;
  }
  const base = lower.split('/').pop() || '';
  const ext = base.includes('.') ? base.split('.').pop() || '' : '';
  return TEXT_EXTENSIONS.has(ext);
}

const CONSOLE_BRIDGE_SCRIPT = `<script>
(function(){
  const post = (level, args) => {
    try {
      const text = args.map((a) => {
        if (typeof a === 'string') return a;
        try { return JSON.stringify(a); } catch { return String(a); }
      }).join(' ');
      parent.postMessage({ __codeflowLog: true, level, text }, '*');
    } catch {}
  };
  ['log','warn','error'].forEach((level) => {
    const orig = console[level].bind(console);
    console[level] = (...args) => { orig(...args); post(level, args); };
  });
  window.addEventListener('error', (e) => {
    post('error', [e.message || 'Runtime error']);
  });
})();
</script>`;

function injectConsoleBridge(html: string): string {
  if (/<head[^>]*>/i.test(html)) {
    return html.replace(/<head[^>]*>/i, (m) => `${m}\n${CONSOLE_BRIDGE_SCRIPT}`);
  }
  return `${CONSOLE_BRIDGE_SCRIPT}\n${html}`;
}

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const t = TRANSLATIONS[settings.language];

  const [activeNav, setActiveNav] = useState<NavTab>('workspace');
  const [files, setFiles] = useState<CodeFile[]>(() => loadFiles());
  const [activeFileId, setActiveFileId] = useState<string>(() => loadFiles()[0].id);
  const [openTabIds, setOpenTabIds] = useState<string[]>(() => loadFiles().slice(0, 2).map((f) => f.id));
  const [undoSnapshots, setUndoSnapshots] = useState<Record<string, string>>({});
  const [fileVersions, setFileVersions] = useState<Record<string, FileVersion[]>>(() =>
    loadVersions()
  );
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [pendingDiff, setPendingDiff] = useState<PendingDiff | null>(null);

  // Chat thread history state
  const initialThreadsRef = useRef<ChatThread[] | null>(null);
  if (!initialThreadsRef.current) {
    initialThreadsRef.current = loadThreads();
  }
  const [threads, setThreads] = useState<ChatThread[]>(initialThreadsRef.current);
  const [activeThreadId, setActiveThreadId] = useState<string>(initialThreadsRef.current[0].id);
  const [showThreadList, setShowThreadList] = useState(false);
  const [inputMessage, setInputMessage] = useState('');
  const [chatUseSearch, setChatUseSearch] = useState<boolean>(
    () => loadSettings().defaultSearchGrounding
  );
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Project generator state
  const [projectPrompt, setProjectPrompt] = useState('');
  const [isGeneratingProject, setIsGeneratingProject] = useState(false);
  const [generatorError, setGeneratorError] = useState<string | null>(null);

  // Preview, Runner, Import/Export & Logs state
  const [showLogs, setShowLogs] = useState(false);
  const [showPreview, setShowPreview] = useState(true);
  const [previewDevice, setPreviewDevice] = useState<PreviewDevice>('desktop');
  const [previewKey, setPreviewKey] = useState(0);
  const [jsRunnerSrcDoc, setJsRunnerSrcDoc] = useState<string | null>(null);
  const [jsRunnerKey, setJsRunnerKey] = useState(0);
  const [showMobileChat, setShowMobileChat] = useState(false);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [copied, setCopied] = useState(false);
  const [showNewFileDialog, setShowNewFileDialog] = useState(false);
  const [newFileName, setNewFileName] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  const chatScrollRef = useRef<HTMLDivElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);
  const dragCounterRef = useRef(0);

  const activeFile = files.find((f) => f.id === activeFileId) || files[0];
  const activeThread = threads.find((th) => th.id === activeThreadId) || threads[0];
  const messages = activeThread?.messages || [];

  const isPreviewable =
    activeFile.language === 'html' ||
    activeFile.name.toLowerCase().endsWith('.html') ||
    activeFile.name.toLowerCase().endsWith('.htm') ||
    activeFile.name.toLowerCase().endsWith('.svg');

  const isRunnableJs =
    activeFile.language === 'javascript' ||
    activeFile.name.toLowerCase().endsWith('.js') ||
    activeFile.name.toLowerCase().endsWith('.mjs');

  const canUndo = undoSnapshots[activeFile.id] !== undefined;

  const previewSrcDoc = useMemo(() => {
    if (!isPreviewable) return '';
    return injectConsoleBridge(activeFile.content);
  }, [activeFile.content, isPreviewable]);

  // Localized short UI labels for workspace controls
  const ui = useMemo(() => {
    const map: Record<
      LanguageCode,
      {
        preview: string;
        apply: string;
        undo: string;
        stop: string;
        diffTitle: string;
        noChanges: string;
        history: string;
        historyEmpty: string;
        restore: string;
        importFiles: string;
        exportZip: string;
        fixError: string;
        desktop: string;
        tablet: string;
        mobile: string;
        newChat: string;
        chatHistory: string;
        dropHint: string;
        beforeAi: string;
        beforeRestore: string;
        beforeImport: string;
        restored: string;
        imported: string;
        untitledChat: string;
        prompts: string[];
      }
    > = {
      fr: {
        preview: 'Aperçu',
        apply: 'Appliquer',
        undo: 'Annuler IA',
        stop: 'Arrêter',
        diffTitle: 'Aperçu des modifications',
        noChanges: 'Aucune différence détectée avec le fichier actuel.',
        history: 'Historique',
        historyEmpty: 'Aucune version enregistrée pour ce fichier.',
        restore: 'Restaurer',
        importFiles: 'Importer',
        exportZip: 'Export ZIP',
        fixError: 'Corriger',
        desktop: 'Bureau',
        tablet: 'Tablette',
        mobile: 'Mobile',
        newChat: 'Nouveau chat',
        chatHistory: 'Discussions',
        dropHint: 'Déposez vos fichiers ou un .zip ici',
        beforeAi: 'Avant modification IA',
        beforeRestore: 'Avant restauration',
        beforeImport: 'Avant import',
        restored: 'Version restaurée',
        imported: 'Import terminé',
        untitledChat: 'Nouvelle discussion',
        prompts: [
          'Transforme ce fichier en jeu du serpent jouable',
          'Ajoute des tours (laps) au chronomètre',
          'Explique ce code simplement',
        ],
      },
      en: {
        preview: 'Preview',
        apply: 'Apply',
        undo: 'Undo AI',
        stop: 'Stop',
        diffTitle: 'Review changes',
        noChanges: 'No differences found compared to the current file.',
        history: 'History',
        historyEmpty: 'No saved versions for this file yet.',
        restore: 'Restore',
        importFiles: 'Import',
        exportZip: 'Export ZIP',
        fixError: 'Fix',
        desktop: 'Desktop',
        tablet: 'Tablet',
        mobile: 'Mobile',
        newChat: 'New chat',
        chatHistory: 'Threads',
        dropHint: 'Drop code files or a .zip archive here',
        beforeAi: 'Before AI edit',
        beforeRestore: 'Before restore',
        beforeImport: 'Before import',
        restored: 'Version restored',
        imported: 'Import complete',
        untitledChat: 'New conversation',
        prompts: [
          'Turn this file into a playable Snake game',
          'Add lap timing to the stopwatch',
          'Explain this code concisely',
        ],
      },
      es: {
        preview: 'Vista previa',
        apply: 'Aplicar',
        undo: 'Deshacer IA',
        stop: 'Detener',
        diffTitle: 'Revisar cambios',
        noChanges: 'No hay diferencias con el archivo actual.',
        history: 'Historial',
        historyEmpty: 'Aún no hay versiones guardadas para este archivo.',
        restore: 'Restaurar',
        importFiles: 'Importar',
        exportZip: 'Exportar ZIP',
        fixError: 'Corregir',
        desktop: 'Escritorio',
        tablet: 'Tableta',
        mobile: 'Móvil',
        newChat: 'Nuevo chat',
        chatHistory: 'Conversaciones',
        dropHint: 'Suelta archivos o un .zip aquí',
        beforeAi: 'Antes de cambio IA',
        beforeRestore: 'Antes de restaurar',
        beforeImport: 'Antes de importar',
        restored: 'Versión restaurada',
        imported: 'Importación lista',
        untitledChat: 'Nueva conversación',
        prompts: [
          'Convierte este archivo en un juego de la serpiente',
          'Añade vueltas al cronómetro',
          'Explica este código',
        ],
      },
      de: {
        preview: 'Vorschau',
        apply: 'Anwenden',
        undo: 'KI rückgängig',
        stop: 'Stopp',
        diffTitle: 'Änderungen prüfen',
        noChanges: 'Keine Unterschiede zur aktuellen Datei.',
        history: 'Verlauf',
        historyEmpty: 'Noch keine gespeicherten Versionen für diese Datei.',
        restore: 'Wiederherstellen',
        importFiles: 'Importieren',
        exportZip: 'ZIP-Export',
        fixError: 'Beheben',
        desktop: 'Desktop',
        tablet: 'Tablet',
        mobile: 'Mobil',
        newChat: 'Neuer Chat',
        chatHistory: 'Verläufe',
        dropHint: 'Dateien oder .zip hier ablegen',
        beforeAi: 'Vor KI-Änderung',
        beforeRestore: 'Vor Wiederherstellung',
        beforeImport: 'Vor Import',
        restored: 'Version wiederhergestellt',
        imported: 'Import abgeschlossen',
        untitledChat: 'Neues Gespräch',
        prompts: [
          'Erstelle ein spielbares Snake-Spiel',
          'Füge Rundenzeiten zur Stoppuhr hinzu',
          'Erkläre diesen Code kurz',
        ],
      },
      pt: {
        preview: 'Prévia',
        apply: 'Aplicar',
        undo: 'Desfazer IA',
        stop: 'Parar',
        diffTitle: 'Revisar alterações',
        noChanges: 'Nenhuma diferença em relação ao arquivo atual.',
        history: 'Histórico',
        historyEmpty: 'Nenhuma versão salva para este arquivo.',
        restore: 'Restaurar',
        importFiles: 'Importar',
        exportZip: 'Exportar ZIP',
        fixError: 'Corrigir',
        desktop: 'Desktop',
        tablet: 'Tablet',
        mobile: 'Celular',
        newChat: 'Novo chat',
        chatHistory: 'Conversas',
        dropHint: 'Solte arquivos ou um .zip aqui',
        beforeAi: 'Antes da edição IA',
        beforeRestore: 'Antes de restaurar',
        beforeImport: 'Antes de importar',
        restored: 'Versão restaurada',
        imported: 'Importação concluída',
        untitledChat: 'Nova conversa',
        prompts: [
          'Transforme este arquivo em um jogo da cobrinha',
          'Adicione voltas ao cronômetro',
          'Explique este código',
        ],
      },
      ja: {
        preview: 'プレビュー',
        apply: '適用',
        undo: 'AIを元に戻す',
        stop: '停止',
        diffTitle: '変更内容の確認',
        noChanges: '現在のファイルとの差分はありません。',
        history: '履歴',
        historyEmpty: 'このファイルの保存履歴はまだありません。',
        restore: '復元',
        importFiles: 'インポート',
        exportZip: 'ZIP出力',
        fixError: '修正',
        desktop: 'デスクトップ',
        tablet: 'タブレット',
        mobile: 'モバイル',
        newChat: '新規チャット',
        chatHistory: '履歴一覧',
        dropHint: 'ファイルまたは .zip をここにドロップ',
        beforeAi: 'AI変更前',
        beforeRestore: '復元前',
        beforeImport: 'インポート前',
        restored: 'バージョンを復元しました',
        imported: 'インポート完了',
        untitledChat: '新しい会話',
        prompts: [
          'このファイルを遊べるスネークゲームにする',
          'ストップウォッチにラップ機能を追加する',
          'このコードを簡潔に説明する',
        ],
      },
    };
    return map[settings.language];
  }, [settings.language]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.theme === 'dark');
    document.documentElement.lang = settings.language;
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      window.localStorage.setItem(FILES_STORAGE_KEY, JSON.stringify(files));
    } catch {
      // Ignore storage quota errors
    }
  }, [files]);

  useEffect(() => {
    try {
      window.localStorage.setItem(VERSIONS_STORAGE_KEY, JSON.stringify(fileVersions));
    } catch {
      // Ignore storage quota errors
    }
  }, [fileVersions]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CHATS_STORAGE_KEY, JSON.stringify(threads));
    } catch {
      // Ignore storage quota errors
    }
  }, [threads]);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages, isAiLoading, activeThreadId]);

  // Listen to real console output from sandboxed HTML preview & JS runner
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const data = event.data;
      if (data && data.__codeflowLog) {
        const level: LogEntry['level'] =
          data.level === 'error' ? 'error' : data.level === 'warn' ? 'warn' : 'info';
        appendLog(String(data.text || ''), level);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  const updateSettings = (partial: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...partial };
      if (partial.defaultSearchGrounding !== undefined) {
        setChatUseSearch(partial.defaultSearchGrounding);
      }
      return next;
    });
  };

  const resetSettings = () => {
    setSettings(DEFAULT_SETTINGS);
    setChatUseSearch(DEFAULT_SETTINGS.defaultSearchGrounding);
  };

  const appendLog = (text: string, level: LogEntry['level'] = 'info') => {
    const time = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    setLogs((prev) => [...prev.slice(-99), { time, level, text }]);
  };

  const saveFileVersion = (fileId: string, content: string, label: string) => {
    const timestamp = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    const entry: FileVersion = {
      id: `v-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp,
      label,
      content,
    };
    setFileVersions((prev) => ({
      ...prev,
      [fileId]: [entry, ...(prev[fileId] || [])].slice(0, MAX_FILE_VERSIONS),
    }));
  };

  const handleCodeChange = (content: string) => {
    setFiles((prev) => prev.map((f) => (f.id === activeFile.id ? { ...f, content } : f)));
  };

  const handleConfirmDiff = () => {
    if (!pendingDiff) return;
    const { fileId, fileName, original, proposed, label, isPreviewable: diffPreviewable } =
      pendingDiff;
    saveFileVersion(fileId, original, label || ui.beforeAi);
    setUndoSnapshots((prev) => ({ ...prev, [fileId]: original }));
    setFiles((prev) => prev.map((f) => (f.id === fileId ? { ...f, content: proposed } : f)));
    if (diffPreviewable) {
      setShowPreview(true);
      setPreviewKey((k) => k + 1);
    }
    setShowLogs(true);
    appendLog(`${label}: ${fileName}`);
    setPendingDiff(null);
  };

  const handleRestoreVersion = (content: string) => {
    saveFileVersion(activeFile.id, activeFile.content, ui.beforeRestore);
    setUndoSnapshots((prev) => ({ ...prev, [activeFile.id]: activeFile.content }));
    handleCodeChange(content);
    setShowHistoryModal(false);
    if (isPreviewable) {
      setPreviewKey((k) => k + 1);
    }
    appendLog(`${ui.restored}: ${activeFile.name}`);
  };

  const handleUndoAi = () => {
    const snapshot = undoSnapshots[activeFile.id];
    if (snapshot === undefined) return;
    handleCodeChange(snapshot);
    setUndoSnapshots((prev) => {
      const copy = { ...prev };
      delete copy[activeFile.id];
      return copy;
    });
    appendLog(`${ui.restored}: ${activeFile.name}`);
  };

  const handleNewChat = () => {
    if (isAiLoading) handleStopStream();
    const fresh = makeEmptyThread();
    setThreads((prev) => [fresh, ...prev]);
    setActiveThreadId(fresh.id);
    setAiError(null);
    setShowThreadList(false);
  };

  const handleDeleteThread = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setThreads((prev) => {
      const next = prev.filter((th) => th.id !== id);
      if (next.length === 0) {
        const fresh = makeEmptyThread();
        setActiveThreadId(fresh.id);
        return [fresh];
      }
      if (activeThreadId === id) {
        setActiveThreadId(next[0].id);
      }
      return next;
    });
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(activeFile.content);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadFile = () => {
    const blob = new Blob([activeFile.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = activeFile.name;
    link.click();
    URL.revokeObjectURL(url);
  };

  const createAndOpenFile = (name: string, content: string, language?: string) => {
    const trimmedName = name.trim();
    if (!trimmedName) return;
    const newFile: CodeFile = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: trimmedName,
      language: language || inferLanguage(trimmedName),
      content,
    };
    setFiles((prev) => [...prev, newFile]);
    setActiveFileId(newFile.id);
    setOpenTabIds((prev) => (prev.includes(newFile.id) ? prev : [...prev, newFile.id]));
    setActiveNav('workspace');
    if (newFile.language === 'html' || newFile.language === 'svg') {
      setShowPreview(true);
    }
  };

  const handleCreateFileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFileName.trim()) return;
    createAndOpenFile(newFileName.trim(), `// ${newFileName.trim()}\n\n`);
    setNewFileName('');
    setShowNewFileDialog(false);
  };

  const handleDeleteFile = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (files.length <= 1) return;
    const nextFiles = files.filter((f) => f.id !== id);
    setFiles(nextFiles);
    setOpenTabIds((prev) => prev.filter((tid) => tid !== id));
    if (activeFileId === id) {
      setActiveFileId(nextFiles[0].id);
    }
  };

  const handleCloseTab = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const nextTabs = openTabIds.filter((tid) => tid !== id);
    setOpenTabIds(nextTabs);
    if (activeFileId === id && nextTabs.length > 0) {
      setActiveFileId(nextTabs[nextTabs.length - 1]);
    }
  };

  const handleImportFileList = async (fileList: FileList | File[]) => {
    const incoming: Array<{ name: string; content: string; language: string }> = [];

    for (const file of Array.from(fileList)) {
      if (file.name.toLowerCase().endsWith('.zip')) {
        try {
          const zip = await JSZip.loadAsync(file);
          for (const [entryPath, entry] of Object.entries(zip.files)) {
            if (entry.dir || !isImportableTextFile(entryPath)) continue;
            const content = await entry.async('string');
            const normalizedName = entryPath.replace(/^\.\//, '');
            incoming.push({
              name: normalizedName,
              content,
              language: inferLanguage(normalizedName),
            });
          }
        } catch {
          appendLog(`ZIP import failed: ${file.name}`, 'error');
          setShowLogs(true);
        }
      } else {
        try {
          const content = await file.text();
          incoming.push({
            name: file.name,
            content,
            language: inferLanguage(file.name),
          });
        } catch {
          appendLog(`Import failed: ${file.name}`, 'error');
          setShowLogs(true);
        }
      }
    }

    if (incoming.length === 0) return;

    let firstImportedId: string | null = null;
    const newVersionEntries: Array<{ fileId: string; content: string }> = [];
    const addedIds: string[] = [];

    setFiles((prev) => {
      const next = [...prev];
      for (const item of incoming) {
        const existingIdx = next.findIndex((f) => f.name === item.name);
        if (existingIdx >= 0) {
          const existing = next[existingIdx];
          newVersionEntries.push({ fileId: existing.id, content: existing.content });
          next[existingIdx] = { ...existing, content: item.content, language: item.language };
          if (!firstImportedId) firstImportedId = existing.id;
          addedIds.push(existing.id);
        } else {
          const created: CodeFile = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            name: item.name,
            language: item.language,
            content: item.content,
          };
          next.push(created);
          if (!firstImportedId) firstImportedId = created.id;
          addedIds.push(created.id);
        }
      }
      return next;
    });

    for (const v of newVersionEntries) {
      saveFileVersion(v.fileId, v.content, ui.beforeImport);
    }

    if (firstImportedId) {
      setActiveFileId(firstImportedId);
      setOpenTabIds((prev) => Array.from(new Set([...prev, ...addedIds])));
      setActiveNav('workspace');
    }
    setShowLogs(true);
    appendLog(`${ui.imported} (${incoming.length})`);
  };

  const handleExportZip = async () => {
    const zip = new JSZip();
    for (const f of files) {
      zip.file(f.name, f.content);
    }
    const blob = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'codeflow-project.zip';
    link.click();
    URL.revokeObjectURL(url);
    appendLog(`Exported codeflow-project.zip (${files.length})`);
  };

  const handleDragEnter = (e: React.DragEvent) => {
    if (!e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
    dragCounterRef.current += 1;
    setIsDragging(true);
  };

  const handleDragOver = (e: React.DragEvent) => {
    if (!e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
  };

  const handleDragLeave = (e: React.DragEvent) => {
    if (!e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
    dragCounterRef.current = Math.max(0, dragCounterRef.current - 1);
    if (dragCounterRef.current === 0) {
      setIsDragging(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    dragCounterRef.current = 0;
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      void handleImportFileList(e.dataTransfer.files);
    }
  };

  const handleStopStream = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsAiLoading(false);
  };

  const sendPromptStreaming = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || isAiLoading) return;

    const targetThreadId = activeThread.id;
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMessage: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp,
    };
    const assistantId = `a-${Date.now() + 1}`;
    const assistantPlaceholder: ChatMessage = {
      id: assistantId,
      role: 'assistant',
      content: '',
      timestamp,
      sources: [],
    };

    const historyForApi = [...messages, userMessage].map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setThreads((prev) =>
      prev.map((th) =>
        th.id === targetThreadId
          ? {
              ...th,
              title: th.title || trimmed.slice(0, 38),
              updatedAt: timestamp,
              messages: [...th.messages, userMessage, assistantPlaceholder],
            }
          : th
      )
    );
    setInputMessage('');
    setAiError(null);
    setIsAiLoading(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const response = await fetch('/api/ai/chat/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          messages: historyForApi,
          currentCode: activeFile.content,
          language: activeFile.language,
          fileName: activeFile.name,
          uiLanguage: settings.language,
          useSearch: chatUseSearch,
        }),
      });

      if (!response.ok || !response.body) {
        const data = await safeReadJson(response);
        throw new Error(data.error || `HTTP ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let accumulated = '';
      let receivedError: string | null = null;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() || '';

        for (const chunk of events) {
          const line = chunk.split('\n').find((l) => l.startsWith('data: '));
          if (!line) continue;

          try {
            const payload = JSON.parse(line.slice(6));
            if (payload.type === 'delta' && payload.text) {
              accumulated += payload.text;
              setThreads((prev) =>
                prev.map((th) =>
                  th.id === targetThreadId
                    ? {
                        ...th,
                        messages: th.messages.map((m) =>
                          m.id === assistantId ? { ...m, content: accumulated } : m
                        ),
                      }
                    : th
                )
              );
            } else if (payload.type === 'done' && Array.isArray(payload.sources)) {
              setThreads((prev) =>
                prev.map((th) =>
                  th.id === targetThreadId
                    ? {
                        ...th,
                        messages: th.messages.map((m) =>
                          m.id === assistantId ? { ...m, sources: payload.sources } : m
                        ),
                      }
                    : th
                )
              );
            } else if (payload.type === 'error') {
              receivedError = payload.error || 'Streaming error.';
            }
          } catch {
            // Ignore partial JSON frames
          }
        }
      }

      if (receivedError) {
        setAiError(receivedError);
        if (!accumulated) {
          setThreads((prev) =>
            prev.map((th) =>
              th.id === targetThreadId
                ? { ...th, messages: th.messages.filter((m) => m.id !== assistantId) }
                : th
            )
          );
        }
      }
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        setAiError(err.message || 'AI request failed.');
        setThreads((prev) =>
          prev.map((th) =>
            th.id === targetThreadId
              ? {
                  ...th,
                  messages: th.messages.filter((m) => !(m.id === assistantId && !m.content)),
                }
              : th
          )
        );
      }
    } finally {
      abortControllerRef.current = null;
      setIsAiLoading(false);
    }
  };

  const handleSendChatMessage = (e: React.FormEvent) => {
    e.preventDefault();
    sendPromptStreaming(inputMessage);
  };

  const handleAiAction = async (label: string, instruction: string) => {
    if (isAiLoading) return;
    const targetFile = activeFile;
    const targetPreviewable = isPreviewable;
    setIsAiLoading(true);
    setAiError(null);
    setShowLogs(true);
    appendLog(`${label}: ${targetFile.name}`);

    try {
      const response = await fetch('/api/ai/refactor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: targetFile.content,
          instruction,
          language: targetFile.language,
          uiLanguage: settings.language,
        }),
      });
      const data = await safeReadJson(response);
      if (!response.ok) {
        throw new Error(data.error || 'Refactor failed.');
      }
      if (typeof data.result === 'string' && data.result.trim()) {
        setPendingDiff({
          fileId: targetFile.id,
          fileName: targetFile.name,
          original: targetFile.content,
          proposed: data.result,
          label,
          isPreviewable: targetPreviewable,
        });
      }
    } catch (err: any) {
      const msg = err.message || 'Quick action failed.';
      setAiError(msg);
      appendLog(msg, 'error');
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleGenerateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectPrompt.trim() || isGeneratingProject) return;

    setIsGeneratingProject(true);
    setGeneratorError(null);

    try {
      const response = await fetch('/api/ai/generate-project', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: projectPrompt.trim(),
          uiLanguage: settings.language,
        }),
      });
      const data = await safeReadJson(response);
      if (!response.ok) {
        throw new Error(data.error || 'Project generation failed.');
      }

      if (Array.isArray(data.files) && data.files.length > 0) {
        const generatedFiles: CodeFile[] = data.files.map((f: any, index: number) => ({
          id: `${Date.now()}-${index}`,
          name: f.name || `file-${index + 1}.ts`,
          language: f.language || inferLanguage(f.name || ''),
          content: f.content || '',
        }));
        setFiles(generatedFiles);
        setActiveFileId(generatedFiles[0].id);
        setOpenTabIds(generatedFiles.map((f) => f.id));
        const firstIsHtml =
          generatedFiles[0].language === 'html' ||
          generatedFiles[0].name.toLowerCase().endsWith('.html');
        setShowPreview(firstIsHtml);
        setPreviewKey((k) => k + 1);
        setShowLogs(true);
        appendLog(data.explanation || `Generated ${generatedFiles.length} files.`);
        setActiveNav('workspace');
      } else {
        throw new Error('No files were returned by the generator.');
      }
    } catch (err: any) {
      setGeneratorError(err.message || 'Project generation failed.');
    } finally {
      setIsGeneratingProject(false);
    }
  };

  const handleRunFile = () => {
    setShowLogs(true);
    if (isPreviewable) {
      setShowPreview(true);
      setPreviewKey((k) => k + 1);
      appendLog(`Preview refreshed: ${activeFile.name}`);
      return;
    }

    if (isRunnableJs) {
      setLogs([{ time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }), level: 'info', text: `Running ${activeFile.name}...` }]);
      const escapedCode = activeFile.content.replace(/<\/script>/gi, '<\\/script>');
      const runnerDoc = `<!doctype html><html><head>${CONSOLE_BRIDGE_SCRIPT}</head><body><script>try{${escapedCode}}catch(e){console.error(e && e.message ? e.message : String(e));}<\/script></body></html>`;
      setJsRunnerSrcDoc(runnerDoc);
      setJsRunnerKey((k) => k + 1);
      return;
    }

    // For TS/Python/other files, ask user to preview HTML or run JS cleanly
    appendLog(`${activeFile.name} (${activeFile.content.split('\n').length} ${t.editor.lines}) — ready`);
  };

  const handleApplyChatCode = (code: string, language: string) => {
    setPendingDiff({
      fileId: activeFile.id,
      fileName: activeFile.name,
      original: activeFile.content,
      proposed: code,
      label: `${ui.apply} (${language})`,
      isPreviewable: isPreviewable || language === 'html' || language === 'svg',
    });
  };

  const handleCreateFileFromChat = (code: string, language: string) => {
    const ext = extensionForLanguage(language);
    const baseName = ext === 'html' ? 'index.html' : `snippet-${files.length + 1}.${ext}`;
    const uniqueName = files.some((f) => f.name === baseName)
      ? `file-${files.length + 1}.${ext}`
      : baseName;
    createAndOpenFile(uniqueName, code, inferLanguage(uniqueName));
  };

  const handleImportFromGitHub = (incoming: WorkspaceFileInput[], openFirst = true) => {
    if (incoming.length === 0) return;
    let firstId: string | null = null;
    const versionSnapshots: Array<{ fileId: string; content: string }> = [];
    const addedIds: string[] = [];

    setFiles((prev) => {
      const next = [...prev];
      for (const item of incoming) {
        const existingIdx = next.findIndex((f) => f.name === item.name);
        const lang = inferLanguage(item.name);
        if (existingIdx >= 0) {
          const existing = next[existingIdx];
          versionSnapshots.push({ fileId: existing.id, content: existing.content });
          next[existingIdx] = { ...existing, content: item.content, language: lang };
          if (!firstId) firstId = existing.id;
          addedIds.push(existing.id);
        } else {
          const created: CodeFile = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            name: item.name,
            language: lang,
            content: item.content,
          };
          next.push(created);
          if (!firstId) firstId = created.id;
          addedIds.push(created.id);
        }
      }
      return next;
    });

    for (const snap of versionSnapshots) {
      saveFileVersion(snap.fileId, snap.content, ui.beforeImport);
    }

    if (openFirst && firstId) {
      setActiveFileId(firstId);
      setOpenTabIds((prev) => Array.from(new Set([...prev, ...addedIds])));
      setActiveNav('workspace');
    }
    setShowLogs(true);
    appendLog(`GitHub: ${ui.imported} (${incoming.length})`);
  };

  const navItems: Array<{ id: NavTab; label: string }> = [
    { id: 'workspace', label: t.nav.workspace },
    { id: 'generator', label: t.nav.generator },
    { id: 'github', label: t.nav.github },
    { id: 'research', label: t.nav.research },
    { id: 'search', label: t.nav.search },
    { id: 'maps', label: t.nav.maps },
    { id: 'video', label: t.nav.video },
    { id: 'settings', label: t.nav.settings },
  ];

  const lineCount = activeFile.content.split('\n').length;

  return (
    <div
      className="relative flex flex-col h-screen w-screen overflow-hidden bg-neutral-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100"
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Hidden File/ZIP Import Input */}
      <input
        ref={importInputRef}
        type="file"
        multiple
        accept=".html,.htm,.css,.js,.mjs,.cjs,.jsx,.ts,.tsx,.json,.py,.md,.sql,.sh,.svg,.txt,.xml,.yaml,.yml,.toml,.zip"
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            void handleImportFileList(e.target.files);
          }
          e.target.value = '';
        }}
      />

      {/* Drag & Drop Overlay */}
      {isDragging && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-cyan-950/60 backdrop-blur-[2px]">
          <div className="flex flex-col items-center gap-3 rounded-xl border-2 border-dashed border-cyan-400 bg-white/95 dark:bg-slate-900/95 px-10 py-8 text-center shadow-2xl">
            <Upload className="h-8 w-8 text-cyan-600 dark:text-cyan-400" />
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {ui.dropHint}
            </p>
          </div>
        </div>
      )}

      {/* Hidden JS Execution Sandbox */}
      {jsRunnerSrcDoc && (
        <iframe
          key={jsRunnerKey}
          title="JS Sandbox"
          sandbox="allow-scripts"
          srcDoc={jsRunnerSrcDoc}
          className="hidden"
        />
      )}

      {/* Top Bar Contract: 3 clean zones separated by gap-8 */}
      <header className="flex items-center justify-between gap-8 px-6 h-14 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
        <a
          href="#workspace"
          onClick={(e) => {
            e.preventDefault();
            setActiveNav('workspace');
          }}
          className="text-base font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
        >
          {t.brand}
        </a>

        <nav className="flex items-center gap-5 overflow-x-auto no-scrollbar">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveNav(item.id)}
              className={`text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 cursor-pointer ${
                activeNav === item.id
                  ? 'text-slate-900 dark:text-white border-cyan-600 dark:border-cyan-400'
                  : 'text-slate-600 dark:text-slate-400 border-transparent hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <button
          type="button"
          onClick={() => setShowNewFileDialog(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-cyan-500 px-3.5 py-2 text-xs font-medium text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-cyan-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{t.actions.newFile}</span>
        </button>
      </header>

      {/* Main Content */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {activeNav === 'workspace' && (
          <>
            {/* File Explorer Sidebar */}
            <aside className="hidden xl:flex w-56 flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {t.sidebar.files}
                </span>
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => importInputRef.current?.click()}
                    className="p-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    aria-label={ui.importFiles}
                    title={ui.importFiles}
                  >
                    <Upload className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleExportZip()}
                    className="p-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    aria-label={ui.exportZip}
                    title={ui.exportZip}
                  >
                    <Archive className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowNewFileDialog(true)}
                    className="p-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    aria-label={t.actions.newFile}
                    title={t.actions.newFile}
                  >
                    <FilePlus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
                {files.map((file) => {
                  const isActive = file.id === activeFile.id;
                  return (
                    <div
                      key={file.id}
                      onClick={() => {
                        setActiveFileId(file.id);
                        setOpenTabIds((prev) => (prev.includes(file.id) ? prev : [...prev, file.id]));
                      }}
                      className={`group flex items-center justify-between px-2.5 py-2 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                        isActive
                          ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <FileCode className="h-3.5 w-3.5 shrink-0 text-cyan-600 dark:text-cyan-400" />
                        <span className="truncate">{file.name}</span>
                      </div>
                      {files.length > 1 && (
                        <button
                          type="button"
                          onClick={(e) => handleDeleteFile(file.id, e)}
                          className="opacity-0 group-hover:opacity-100 p-0.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                          aria-label={`Delete ${file.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="border-t border-slate-200 dark:border-slate-800 p-3 space-y-2">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {t.sidebar.quickActions}
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    disabled={isAiLoading}
                    onClick={() =>
                      handleAiAction(
                        t.sidebar.refactor,
                        'Refactor and clean up the code for optimal readability and performance.'
                      )
                    }
                    className="rounded-md border border-slate-200 dark:border-slate-700 bg-neutral-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200 hover:border-cyan-500 disabled:opacity-50 transition-colors text-left truncate cursor-pointer"
                  >
                    {t.sidebar.refactor}
                  </button>
                  <button
                    type="button"
                    disabled={isAiLoading}
                    onClick={() =>
                      handleAiAction(
                        t.sidebar.findBugs,
                        'Find and fix any bugs, type issues, or edge cases in this code.'
                      )
                    }
                    className="rounded-md border border-slate-200 dark:border-slate-700 bg-neutral-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200 hover:border-cyan-500 disabled:opacity-50 transition-colors text-left truncate cursor-pointer"
                  >
                    {t.sidebar.findBugs}
                  </button>
                  <button
                    type="button"
                    disabled={isAiLoading}
                    onClick={() =>
                      handleAiAction(
                        t.sidebar.docstrings,
                        'Add concise, accurate comments/docstrings explaining public functions and types.'
                      )
                    }
                    className="rounded-md border border-slate-200 dark:border-slate-700 bg-neutral-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200 hover:border-cyan-500 disabled:opacity-50 transition-colors text-left truncate cursor-pointer"
                  >
                    {t.sidebar.docstrings}
                  </button>
                  <button
                    type="button"
                    disabled={isAiLoading}
                    onClick={() =>
                      handleAiAction(
                        t.sidebar.addTests,
                        'Add unit tests at the bottom or alongside the functions.'
                      )
                    }
                    className="rounded-md border border-slate-200 dark:border-slate-700 bg-neutral-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200 hover:border-cyan-500 disabled:opacity-50 transition-colors text-left truncate cursor-pointer"
                  >
                    {t.sidebar.addTests}
                  </button>
                </div>
              </div>
            </aside>

            {/* Center Editor & Live Preview Pane */}
            <main className="flex flex-1 flex-col min-w-0 bg-neutral-50 dark:bg-slate-950">
              {/* Open File Tabs */}
              <div className="flex items-center overflow-x-auto border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0 no-scrollbar">
                {openTabIds.map((id) => {
                  const file = files.find((f) => f.id === id);
                  if (!file) return null;
                  const isActive = file.id === activeFile.id;
                  return (
                    <div
                      key={file.id}
                      onClick={() => setActiveFileId(file.id)}
                      className={`group flex items-center gap-2 px-4 py-2.5 text-xs font-medium border-r border-slate-200 dark:border-slate-800 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                        isActive
                          ? 'bg-neutral-50 dark:bg-slate-950 text-slate-900 dark:text-white border-t-2 border-t-cyan-600 dark:border-t-cyan-400'
                          : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                      }`}
                    >
                      <span>{file.name}</span>
                      {openTabIds.length > 1 && (
                        <button
                          type="button"
                          onClick={(e) => handleCloseTab(file.id, e)}
                          className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                          aria-label={`Close ${file.name}`}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  );
                })}
                {/* Show file switcher button for extra files not open */}
                {files
                  .filter((f) => !openTabIds.includes(f.id))
                  .map((file) => (
                    <button
                      key={file.id}
                      type="button"
                      onClick={() => {
                        setOpenTabIds((prev) => [...prev, file.id]);
                        setActiveFileId(file.id);
                      }}
                      className="xl:hidden px-3 py-2.5 text-xs text-slate-400 hover:text-slate-900 dark:hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      + {file.name}
                    </button>
                  ))}
              </div>

              {/* Editor Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2 border-b border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60 shrink-0">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono">
                  <span className="text-slate-900 dark:text-slate-100 font-medium">
                    {activeFile.name}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{activeFile.language}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {lineCount} {t.editor.lines}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowMobileChat((prev) => !prev)}
                    className="md:hidden inline-flex items-center gap-1.5 rounded-md border border-cyan-600 px-2.5 py-1 text-xs font-medium text-cyan-700 dark:text-cyan-400 cursor-pointer whitespace-nowrap"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    {t.chat.title}
                  </button>
                  {canUndo && (
                    <button
                      type="button"
                      onClick={handleUndoAi}
                      className="inline-flex items-center gap-1.5 rounded-md border border-amber-400/70 bg-amber-50 dark:bg-amber-950/40 px-2.5 py-1 text-xs font-medium text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-950/70 cursor-pointer whitespace-nowrap"
                    >
                      <Undo2 className="h-3.5 w-3.5" />
                      {ui.undo}
                    </button>
                  )}
                  {isPreviewable && (
                    <button
                      type="button"
                      onClick={() => setShowPreview((prev) => !prev)}
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        showPreview
                          ? 'border-cyan-600 bg-cyan-50 dark:bg-cyan-950/60 text-cyan-800 dark:text-cyan-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      {ui.preview}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowLogs((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Terminal className="h-3.5 w-3.5" />
                    {t.sidebar.terminal}
                  </button>
                  <button
                    type="button"
                    onClick={handleRunFile}
                    className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1 text-xs font-medium text-white hover:bg-emerald-500 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    {t.actions.run}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowHistoryModal(true)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
                    aria-label={ui.history}
                    title={ui.history}
                  >
                    <History className="h-3.5 w-3.5" />
                    <span className="hidden lg:inline">{ui.history}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => importInputRef.current?.click()}
                    className="xl:hidden inline-flex items-center rounded-md border border-slate-200 dark:border-slate-700 px-2 py-1 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    aria-label={ui.importFiles}
                    title={ui.importFiles}
                  >
                    <Upload className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleExportZip()}
                    className="xl:hidden inline-flex items-center rounded-md border border-slate-200 dark:border-slate-700 px-2 py-1 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    aria-label={ui.exportZip}
                    title={ui.exportZip}
                  >
                    <Archive className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
                    aria-label={t.actions.copy}
                  >
                    {copied ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadFile}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
                    aria-label={t.actions.download}
                  >
                    <Download className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Syntax-highlighted Code Editor + Optional Responsive Live Preview */}
              <div className="flex flex-1 min-h-0 overflow-hidden bg-white dark:bg-slate-950">
                <div
                  className={`flex flex-1 min-w-0 min-h-0 overflow-hidden ${
                    showPreview && isPreviewable ? 'border-r border-slate-200 dark:border-slate-800' : ''
                  }`}
                >
                  <CodeEditor
                    value={activeFile.content}
                    language={activeFile.language}
                    fontSize={settings.fontSize}
                    tabSize={settings.tabSize}
                    wordWrap={settings.wordWrap}
                    onChange={handleCodeChange}
                    onRunShortcut={handleRunFile}
                  />
                </div>
                {showPreview && isPreviewable && (
                  <div className="w-[48%] h-full shrink-0 flex flex-col bg-neutral-100 dark:bg-slate-900/70">
                    <div className="flex items-center justify-between gap-2 px-3 py-1.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
                      <div className="flex items-center gap-1">
                        {(
                          [
                            { id: 'desktop', icon: Monitor, label: ui.desktop },
                            { id: 'tablet', icon: Tablet, label: ui.tablet },
                            { id: 'mobile', icon: Smartphone, label: ui.mobile },
                          ] as const
                        ).map(({ id, icon: Icon, label }) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => setPreviewDevice(id)}
                            title={label}
                            aria-label={label}
                            className={`inline-flex items-center justify-center rounded p-1 transition-colors cursor-pointer ${
                              previewDevice === id
                                ? 'bg-cyan-50 dark:bg-cyan-950/70 text-cyan-700 dark:text-cyan-300'
                                : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                          >
                            <Icon className="h-3.5 w-3.5" />
                          </button>
                        ))}
                        <span className="ml-2 text-[11px] font-mono tabular-nums text-slate-400">
                          {previewDevice === 'desktop'
                            ? '100%'
                            : previewDevice === 'tablet'
                              ? '768px'
                              : '375px'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPreviewKey((k) => k + 1)}
                        className="p-1 rounded text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        aria-label="Reload preview"
                        title="Reload preview"
                      >
                        <RotateCw className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div
                      className={`flex-1 min-h-0 overflow-auto flex justify-center ${
                        previewDevice === 'desktop' ? '' : 'p-3'
                      }`}
                    >
                      <iframe
                        key={`${activeFile.id}-${previewKey}`}
                        title={`Preview ${activeFile.name}`}
                        sandbox="allow-scripts"
                        srcDoc={previewSrcDoc}
                        className={`h-full bg-white border-0 transition-[width] duration-200 ${
                          previewDevice === 'desktop'
                            ? 'w-full'
                            : previewDevice === 'tablet'
                              ? 'w-[768px] max-w-full rounded-md border border-slate-300 dark:border-slate-700 shadow-sm'
                              : 'w-[375px] max-w-full rounded-md border border-slate-300 dark:border-slate-700 shadow-sm'
                        }`}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Collapsible Console Drawer */}
              {showLogs && (
                <div className="h-36 shrink-0 border-t border-slate-200 dark:border-slate-800 bg-neutral-50 dark:bg-slate-900 flex flex-col">
                  <div className="flex items-center justify-between px-4 py-1.5 border-b border-slate-200 dark:border-slate-800 text-xs">
                    <span className="font-medium text-slate-600 dark:text-slate-300">
                      {t.sidebar.terminal}
                    </span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setLogs([])}
                        className="text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                      >
                        {t.actions.clear}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowLogs(false)}
                        className="text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                        aria-label={t.actions.cancel}
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="flex-1 overflow-y-auto px-4 py-2 font-mono text-xs space-y-1">
                    {logs.length === 0 ? (
                      <p className="text-slate-400">—</p>
                    ) : (
                      logs.map((entry, idx) => (
                        <div
                          key={idx}
                          className={`flex items-start justify-between gap-2 ${
                            entry.level === 'error'
                              ? 'text-rose-600 dark:text-rose-400'
                              : entry.level === 'warn'
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          <div className="min-w-0">
                            <span className="text-slate-400 dark:text-slate-500 mr-2 tabular-nums">
                              {entry.time}
                            </span>
                            <span className="whitespace-pre-wrap break-words">{entry.text}</span>
                          </div>
                          {entry.level === 'error' && (
                            <button
                              type="button"
                              disabled={isAiLoading}
                              onClick={() =>
                                handleAiAction(
                                  ui.fixError,
                                  `Fix the following runtime error while preserving existing behavior: ${entry.text}`
                                )
                              }
                              className="inline-flex items-center gap-1 shrink-0 rounded border border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/60 px-2 py-0.5 font-sans text-[11px] font-medium text-rose-700 dark:text-rose-200 hover:bg-rose-100 dark:hover:bg-rose-900/60 disabled:opacity-50 cursor-pointer"
                            >
                              <Wrench className="h-3 w-3" />
                              {ui.fixError}
                            </button>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </main>

            {/* Right Streaming AI Chat Panel */}
            <aside
              className={`${
                showMobileChat
                  ? 'fixed inset-y-14 right-0 z-40 flex w-full max-w-sm shadow-xl'
                  : 'hidden md:flex w-80 lg:w-96'
              } flex-col border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0`}
            >
              <div className="relative border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between gap-2 px-4 py-3">
                  <button
                    type="button"
                    onClick={() => setShowThreadList((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 min-w-0 text-xs font-semibold text-slate-900 dark:text-slate-100 hover:text-cyan-700 dark:hover:text-cyan-300 cursor-pointer"
                    title={ui.chatHistory}
                  >
                    <span className="truncate">{activeThread.title || t.chat.title}</span>
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  </button>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={handleNewChat}
                      className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      aria-label={ui.newChat}
                      title={ui.newChat}
                    >
                      <MessageSquarePlus className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setChatUseSearch((prev) => !prev)}
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        chatUseSearch
                          ? 'border-cyan-600 bg-cyan-50 dark:bg-cyan-950/60 text-cyan-800 dark:text-cyan-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <Globe className="h-3 w-3" />
                      {t.chat.webSearchToggle}
                    </button>
                    {showMobileChat && (
                      <button
                        type="button"
                        onClick={() => setShowMobileChat(false)}
                        className="md:hidden p-1 rounded text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                        aria-label={t.actions.cancel}
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                {showThreadList && (
                  <div className="max-h-56 overflow-y-auto border-t border-slate-200 dark:border-slate-800 bg-neutral-50 dark:bg-slate-950 p-2 space-y-1">
                    {threads.map((th) => {
                      const isCurrent = th.id === activeThread.id;
                      return (
                        <div
                          key={th.id}
                          onClick={() => {
                            if (isAiLoading) handleStopStream();
                            setActiveThreadId(th.id);
                            setShowThreadList(false);
                          }}
                          className={`group flex items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-xs cursor-pointer transition-colors ${
                            isCurrent
                              ? 'bg-cyan-50 dark:bg-cyan-950/50 text-cyan-900 dark:text-cyan-200'
                              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="truncate font-medium">
                              {th.title || ui.untitledChat}
                            </div>
                            <div className="text-[11px] font-mono text-slate-400 tabular-nums">
                              {th.updatedAt} · {th.messages.length}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => handleDeleteThread(th.id, e)}
                            className="opacity-70 hover:opacity-100 p-1 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer shrink-0"
                            aria-label="Delete thread"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div ref={chatScrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
                {messages.length === 0 ? (
                  <div className="space-y-3">
                    <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-neutral-50 dark:bg-slate-950 p-3 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                      {t.chat.welcome}
                    </div>
                    <div className="space-y-1.5">
                      {ui.prompts.map((starter) => (
                        <button
                          key={starter}
                          type="button"
                          onClick={() => sendPromptStreaming(starter)}
                          className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3 py-2 text-left text-xs text-slate-700 dark:text-slate-300 hover:border-cyan-500 transition-colors cursor-pointer"
                        >
                          {starter}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[96%] rounded-lg p-3 text-xs leading-relaxed ${
                          msg.role === 'user'
                            ? 'bg-cyan-600 text-white whitespace-pre-wrap'
                            : 'w-full border border-slate-200 dark:border-slate-800 bg-neutral-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {msg.role === 'user' ? (
                          msg.content
                        ) : msg.content ? (
                          <ChatMessageContent
                            content={msg.content}
                            onApplyCode={handleApplyChatCode}
                            onCreateFileFromCode={handleCreateFileFromChat}
                            copyLabel={t.actions.copy}
                            copiedLabel={t.actions.copied}
                            applyLabel={ui.apply}
                            newFileLabel={t.actions.newFile}
                          />
                        ) : (
                          <span className="inline-flex items-center gap-2 text-slate-500 dark:text-slate-400">
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-cyan-600 dark:text-cyan-400" />
                            {t.chat.thinking}
                          </span>
                        )}
                        {msg.sources && msg.sources.length > 0 && (
                          <div className="mt-3 border-t border-slate-200 dark:border-slate-800 pt-2 space-y-1">
                            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                              {t.chat.sources}
                            </p>
                            {msg.sources.map((src) => (
                              <a
                                key={src.url}
                                href={src.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-1 text-[11px] text-cyan-700 dark:text-cyan-400 hover:underline truncate"
                              >
                                <ExternalLink className="h-3 w-3 shrink-0" />
                                <span className="truncate">{src.title || src.url}</span>
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                      <span className="mt-1 px-1 text-[11px] text-slate-400 tabular-nums">
                        {msg.timestamp}
                      </span>
                    </div>
                  ))
                )}

                {aiError && (
                  <div className="flex items-start gap-2 rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 p-3 text-xs text-rose-800 dark:text-rose-200">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span className="break-words">
                      {t.chat.errorPrefix}: {aiError}
                    </span>
                  </div>
                )}
              </div>

              <form
                onSubmit={handleSendChatMessage}
                className="border-t border-slate-200 dark:border-slate-800 p-3 flex gap-2"
              >
                <input
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  placeholder={t.chat.placeholder}
                  className="flex-1 min-w-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-neutral-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
                {isAiLoading ? (
                  <button
                    type="button"
                    onClick={handleStopStream}
                    className="inline-flex items-center justify-center rounded-lg bg-slate-700 px-3 py-2 text-white hover:bg-slate-600 transition-colors cursor-pointer shrink-0"
                    aria-label={ui.stop}
                    title={ui.stop}
                  >
                    <Square className="h-3.5 w-3.5 fill-current" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={!inputMessage.trim()}
                    className="inline-flex items-center justify-center rounded-lg bg-cyan-600 px-3 py-2 text-white hover:bg-cyan-500 disabled:opacity-50 transition-colors cursor-pointer shrink-0"
                    aria-label={t.actions.send}
                  >
                    <Send className="h-3.5 w-3.5" />
                  </button>
                )}
              </form>
            </aside>
          </>
        )}

        {activeNav === 'research' && (
          <ResearchPanel
            t={t}
            uiLanguage={settings.language}
            onSaveMarkdown={(filename, content) => createAndOpenFile(filename, content, 'markdown')}
          />
        )}

        {activeNav === 'search' && <SearchPanel t={t} uiLanguage={settings.language} />}

        {activeNav === 'maps' && <MapsPanel t={t} uiLanguage={settings.language} />}

        {activeNav === 'video' && <VideoPanel t={t} uiLanguage={settings.language} />}

        {activeNav === 'github' && (
          <GitHubPanel
            language={settings.language}
            workspaceFiles={files.map((f) => ({ name: f.name, content: f.content }))}
            activeFile={{ name: activeFile.name, content: activeFile.content }}
            onImportFiles={handleImportFromGitHub}
          />
        )}

        {activeNav === 'generator' && (
          <div className="flex-1 overflow-y-auto bg-neutral-50 dark:bg-slate-950 p-6 md:p-10">
            <div className="max-w-3xl mx-auto space-y-8">
              <div>
                <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                  {t.generator.title}
                </h1>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                  {t.generator.subtitle}
                </p>
              </div>

              <form onSubmit={handleGenerateProject} className="space-y-4">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {t.generator.promptLabel}
                </label>
                <textarea
                  value={projectPrompt}
                  onChange={(e) => setProjectPrompt(e.target.value)}
                  placeholder={t.generator.promptPlaceholder}
                  rows={4}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
                <button
                  type="submit"
                  disabled={isGeneratingProject || !projectPrompt.trim()}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-cyan-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-cyan-500 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {isGeneratingProject && <Loader2 className="h-4 w-4 animate-spin" />}
                  {t.generator.button}
                </button>
              </form>

              {generatorError && (
                <div className="flex items-start gap-3 rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 p-4 text-sm text-rose-800 dark:text-rose-200">
                  <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
                  <span className="break-words">
                    {t.chat.errorPrefix}: {generatorError}
                  </span>
                </div>
              )}

              <div className="space-y-3">
                <h2 className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  {t.generator.startersTitle}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {t.generator.starters.map((starter) => (
                    <button
                      key={starter}
                      type="button"
                      onClick={() => setProjectPrompt(starter)}
                      className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-left text-xs text-slate-700 dark:text-slate-300 hover:border-cyan-500 transition-colors cursor-pointer"
                    >
                      {starter}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeNav === 'settings' && (
          <SettingsPanel
            t={t}
            settings={settings}
            onUpdate={updateSettings}
            onReset={resetSettings}
          />
        )}
      </div>

      {/* New File Dialog */}
      {showNewFileDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {t.modal.newFileTitle}
              </h2>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                {t.modal.newFileDesc}
              </p>
            </div>
            <form onSubmit={handleCreateFileSubmit} className="space-y-4">
              <input
                type="text"
                autoFocus
                value={newFileName}
                onChange={(e) => setNewFileName(e.target.value)}
                placeholder={t.modal.placeholder}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-neutral-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewFileDialog(false)}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {t.actions.cancel}
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-cyan-600 px-4 py-2 text-xs font-medium text-white hover:bg-cyan-500 cursor-pointer"
                >
                  {t.actions.create}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Visual Diff Approval Modal */}
      {pendingDiff && (
        <DiffModal
          fileName={pendingDiff.fileName}
          title={ui.diffTitle}
          originalCode={pendingDiff.original}
          proposedCode={pendingDiff.proposed}
          applyLabel={ui.apply}
          cancelLabel={t.actions.cancel}
          noChangesLabel={ui.noChanges}
          onApply={handleConfirmDiff}
          onCancel={() => setPendingDiff(null)}
        />
      )}

      {/* File Version History Modal */}
      {showHistoryModal && (
        <HistoryModal
          fileName={activeFile.name}
          title={ui.history}
          emptyLabel={ui.historyEmpty}
          restoreLabel={ui.restore}
          closeLabel={t.actions.cancel}
          versions={fileVersions[activeFile.id] || []}
          onRestore={handleRestoreVersion}
          onClose={() => setShowHistoryModal(false)}
        />
      )}
    </div>
  );
}
