import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileCode,
  Folder,
  GitBranch,
  GitCommitHorizontal,
  Globe,
  Loader2,
  Lock,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  Star,
  Upload,
} from 'lucide-react';
import type { LanguageCode } from '../i18n';

interface GitHubUser {
  login: string;
  name: string | null;
  avatarUrl: string;
  htmlUrl: string;
}

interface GitHubRepo {
  id: number;
  name: string;
  fullName: string;
  owner: string;
  description: string;
  private: boolean;
  defaultBranch: string;
  language: string | null;
  stars: number;
  htmlUrl: string;
  updatedAt: string;
}

interface RepoEntry {
  name: string;
  path: string;
  type: 'dir' | 'file';
  size: number;
  sha: string;
}

export interface WorkspaceFileInput {
  name: string;
  content: string;
}

interface GitHubPanelProps {
  language: LanguageCode;
  workspaceFiles: WorkspaceFileInput[];
  activeFile: WorkspaceFileInput;
  onImportFiles: (files: WorkspaceFileInput[], openFirst?: boolean) => void;
}

function isTrustedOAuthOrigin(origin: string): boolean {
  return origin === window.location.origin;
}

function safeExternalUrl(url: string | undefined): string {
  if (!url) return '#';
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : '#';
  } catch {
    return '#';
  }
}

export function GitHubPanel({
  language,
  workspaceFiles,
  activeFile,
  onImportFiles,
}: GitHubPanelProps) {
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [configured, setConfigured] = useState(false);
  const [invalidSecrets, setInvalidSecrets] = useState(false);
  const [connected, setConnected] = useState(false);
  const [user, setUser] = useState<GitHubUser | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedCallback, setCopiedCallback] = useState(false);

  const [repos, setRepos] = useState<GitHubRepo[]>([]);
  const [loadingRepos, setLoadingRepos] = useState(false);
  const [repoQuery, setRepoQuery] = useState('');
  const [selectedRepo, setSelectedRepo] = useState<GitHubRepo | null>(null);

  const [currentPath, setCurrentPath] = useState('');
  const [entries, setEntries] = useState<RepoEntry[]>([]);
  const [loadingEntries, setLoadingEntries] = useState(false);
  const [importingFile, setImportingFile] = useState<string | null>(null);
  const [importingAll, setImportingAll] = useState(false);

  const [showNewRepoForm, setShowNewRepoForm] = useState(false);
  const [newRepoName, setNewRepoName] = useState('');
  const [newRepoDesc, setNewRepoDesc] = useState('');
  const [newRepoPrivate, setNewRepoPrivate] = useState(true);
  const [creatingRepo, setCreatingRepo] = useState(false);

  const [commitMessage, setCommitMessage] = useState('Update from CodeFlow');
  const [pushScope, setPushScope] = useState<'all' | 'active'>('all');
  const [pushing, setPushing] = useState(false);
  const [lastCommitUrl, setLastCommitUrl] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const popupRef = useRef<Window | null>(null);
  const pollTimerRef = useRef<number | null>(null);

  const copy = useMemo(() => {
    const map: Record<
      LanguageCode,
      {
        title: string;
        subtitle: string;
        connect: string;
        connecting: string;
        disconnect: string;
        setupTitle: string;
        setupDesc: string;
        invalidSecretsMsg: string;
        callbackLabel: string;
        secretsLabel: string;
        popupBlocked: string;
        searchPlaceholder: string;
        noRepos: string;
        newRepo: string;
        repoNamePlaceholder: string;
        repoDescPlaceholder: string;
        privateLabel: string;
        createRepo: string;
        cancel: string;
        importRepo: string;
        importing: string;
        pushTitle: string;
        commitPlaceholder: string;
        allFiles: string;
        activeFileOnly: string;
        pushButton: string;
        pushing: string;
        viewCommit: string;
        filesTitle: string;
        openInEditor: string;
        emptyFolder: string;
        selectRepoHint: string;
        copied: string;
        copy: string;
      }
    > = {
      fr: {
        title: 'GitHub',
        subtitle: 'Connectez votre compte GitHub pour importer des dépôts et publier vos modifications en un commit.',
        connect: 'Connecter GitHub',
        connecting: 'Connexion...',
        disconnect: 'Déconnecter',
        setupTitle: 'Configuration OAuth GitHub requise',
        setupDesc: 'Ajoutez une application OAuth sur github.com/settings/developers puis renseignez les clés dans Settings > Secrets.',
        invalidSecretsMsg: 'Les valeurs de GITHUB_CLIENT_ID ou GITHUB_CLIENT_SECRET enregistrées dans Settings > Secrets sont invalides. Copiez les vraies clés depuis votre OAuth App GitHub.',
        callbackLabel: 'URL de callback (Authorization callback URL)',
        secretsLabel: 'Variables à définir dans Settings > Secrets',
        popupBlocked: 'Veuillez autoriser les fenêtres pop-up pour connecter votre compte GitHub.',
        searchPlaceholder: 'Filtrer les dépôts...',
        noRepos: 'Aucun dépôt trouvé.',
        newRepo: 'Nouveau dépôt',
        repoNamePlaceholder: 'mon-projet',
        repoDescPlaceholder: 'Description (optionnel)',
        privateLabel: 'Dépôt privé',
        createRepo: 'Créer',
        cancel: 'Annuler',
        importRepo: 'Importer le dépôt',
        importing: 'Import...',
        pushTitle: 'Publier un commit',
        commitPlaceholder: 'Message de commit...',
        allFiles: 'Tout le projet',
        activeFileOnly: 'Fichier actif',
        pushButton: 'Pousser sur GitHub',
        pushing: 'Envoi...',
        viewCommit: 'Voir le commit sur GitHub',
        filesTitle: 'Fichiers du dépôt',
        openInEditor: 'Importer',
        emptyFolder: 'Ce dossier est vide.',
        selectRepoHint: 'Sélectionnez un dépôt à gauche pour parcourir ses fichiers ou pousser vos changements.',
        copied: 'Copié',
        copy: 'Copier',
      },
      en: {
        title: 'GitHub',
        subtitle: 'Connect your GitHub account to import repositories and push workspace changes as a commit.',
        connect: 'Connect GitHub',
        connecting: 'Connecting...',
        disconnect: 'Disconnect',
        setupTitle: 'GitHub OAuth setup required',
        setupDesc: 'Register an OAuth App at github.com/settings/developers and add the credentials in Settings > Secrets.',
        invalidSecretsMsg: 'The saved GITHUB_CLIENT_ID or GITHUB_CLIENT_SECRET in Settings > Secrets looks invalid. Copy the real keys from your GitHub OAuth App.',
        callbackLabel: 'Authorization callback URL',
        secretsLabel: 'Environment variables in Settings > Secrets',
        popupBlocked: 'Please allow popups for this site to connect your GitHub account.',
        searchPlaceholder: 'Filter repositories...',
        noRepos: 'No repositories found.',
        newRepo: 'New repo',
        repoNamePlaceholder: 'my-project',
        repoDescPlaceholder: 'Description (optional)',
        privateLabel: 'Private repository',
        createRepo: 'Create',
        cancel: 'Cancel',
        importRepo: 'Import repo',
        importing: 'Importing...',
        pushTitle: 'Push commit',
        commitPlaceholder: 'Commit message...',
        allFiles: 'All workspace files',
        activeFileOnly: 'Active file only',
        pushButton: 'Push to GitHub',
        pushing: 'Pushing...',
        viewCommit: 'View commit on GitHub',
        filesTitle: 'Repository files',
        openInEditor: 'Import',
        emptyFolder: 'This directory is empty.',
        selectRepoHint: 'Select a repository on the left to browse files or push your workspace changes.',
        copied: 'Copied',
        copy: 'Copy',
      },
      es: {
        title: 'GitHub',
        subtitle: 'Conecta tu cuenta de GitHub para importar repositorios y subir tus cambios en un commit.',
        connect: 'Conectar GitHub',
        connecting: 'Conectando...',
        disconnect: 'Desconectar',
        setupTitle: 'Configuración OAuth de GitHub requerida',
        setupDesc: 'Crea una OAuth App en github.com/settings/developers y añade las claves en Settings > Secrets.',
        invalidSecretsMsg: 'GITHUB_CLIENT_ID o GITHUB_CLIENT_SECRET en Settings > Secrets parece inválido. Copia las claves reales de tu OAuth App de GitHub.',
        callbackLabel: 'URL de callback',
        secretsLabel: 'Variables en Settings > Secrets',
        popupBlocked: 'Permite las ventanas emergentes para conectar GitHub.',
        searchPlaceholder: 'Filtrar repositorios...',
        noRepos: 'No se encontraron repositorios.',
        newRepo: 'Nuevo repo',
        repoNamePlaceholder: 'mi-proyecto',
        repoDescPlaceholder: 'Descripción (opcional)',
        privateLabel: 'Repositorio privado',
        createRepo: 'Crear',
        cancel: 'Cancelar',
        importRepo: 'Importar repo',
        importing: 'Importando...',
        pushTitle: 'Subir commit',
        commitPlaceholder: 'Mensaje del commit...',
        allFiles: 'Todo el proyecto',
        activeFileOnly: 'Solo archivo activo',
        pushButton: 'Subir a GitHub',
        pushing: 'Subiendo...',
        viewCommit: 'Ver commit en GitHub',
        filesTitle: 'Archivos del repositorio',
        openInEditor: 'Importar',
        emptyFolder: 'Esta carpeta está vacía.',
        selectRepoHint: 'Selecciona un repositorio para explorar archivos o subir cambios.',
        copied: 'Copiado',
        copy: 'Copiar',
      },
      de: {
        title: 'GitHub',
        subtitle: 'Verbinde dein GitHub-Konto, um Repositories zu importieren und Änderungen als Commit zu pushen.',
        connect: 'GitHub verbinden',
        connecting: 'Verbinde...',
        disconnect: 'Trennen',
        setupTitle: 'GitHub-OAuth-Einrichtung erforderlich',
        setupDesc: 'Registriere eine OAuth App unter github.com/settings/developers und setze die Keys unter Settings > Secrets.',
        invalidSecretsMsg: 'GITHUB_CLIENT_ID oder GITHUB_CLIENT_SECRET in Settings > Secrets wirkt ungültig. Bitte kopiere die echten Schlüssel aus deiner GitHub OAuth App.',
        callbackLabel: 'Authorization Callback URL',
        secretsLabel: 'Variablen unter Settings > Secrets',
        popupBlocked: 'Bitte erlaube Pop-ups, um dein GitHub-Konto zu verbinden.',
        searchPlaceholder: 'Repositories filtern...',
        noRepos: 'Keine Repositories gefunden.',
        newRepo: 'Neues Repo',
        repoNamePlaceholder: 'mein-projekt',
        repoDescPlaceholder: 'Beschreibung (optional)',
        privateLabel: 'Privates Repository',
        createRepo: 'Erstellen',
        cancel: 'Abbrechen',
        importRepo: 'Repo importieren',
        importing: 'Importiere...',
        pushTitle: 'Commit pushen',
        commitPlaceholder: 'Commit-Nachricht...',
        allFiles: 'Alle Dateien',
        activeFileOnly: 'Nur aktive Datei',
        pushButton: 'Zu GitHub pushen',
        pushing: 'Sende...',
        viewCommit: 'Commit auf GitHub öffnen',
        filesTitle: 'Repository-Dateien',
        openInEditor: 'Importieren',
        emptyFolder: 'Dieser Ordner ist leer.',
        selectRepoHint: 'Wähle links ein Repository aus, um Dateien zu laden oder Änderungen zu pushen.',
        copied: 'Kopiert',
        copy: 'Kopieren',
      },
      pt: {
        title: 'GitHub',
        subtitle: 'Conecte sua conta GitHub para importar repositórios e enviar suas alterações em um commit.',
        connect: 'Conectar GitHub',
        connecting: 'Conectando...',
        disconnect: 'Desconectar',
        setupTitle: 'Configuração OAuth do GitHub necessária',
        setupDesc: 'Crie um OAuth App em github.com/settings/developers e adicione as chaves em Settings > Secrets.',
        invalidSecretsMsg: 'GITHUB_CLIENT_ID ou GITHUB_CLIENT_SECRET em Settings > Secrets parece inválido. Copie as chaves reais do seu GitHub OAuth App.',
        callbackLabel: 'URL de callback',
        secretsLabel: 'Variáveis em Settings > Secrets',
        popupBlocked: 'Permita pop-ups para conectar sua conta GitHub.',
        searchPlaceholder: 'Filtrar repositórios...',
        noRepos: 'Nenhum repositório encontrado.',
        newRepo: 'Novo repo',
        repoNamePlaceholder: 'meu-projeto',
        repoDescPlaceholder: 'Descrição (opcional)',
        privateLabel: 'Repositório privado',
        createRepo: 'Criar',
        cancel: 'Cancelar',
        importRepo: 'Importar repo',
        importing: 'Importando...',
        pushTitle: 'Enviar commit',
        commitPlaceholder: 'Mensagem do commit...',
        allFiles: 'Todos os arquivos',
        activeFileOnly: 'Arquivo ativo',
        pushButton: 'Enviar ao GitHub',
        pushing: 'Enviando...',
        viewCommit: 'Ver commit no GitHub',
        filesTitle: 'Arquivos do repositório',
        openInEditor: 'Importar',
        emptyFolder: 'Esta pasta está vazia.',
        selectRepoHint: 'Selecione um repositório à esquerda para navegar ou enviar alterações.',
        copied: 'Copiado',
        copy: 'Copiar',
      },
      ja: {
        title: 'GitHub',
        subtitle: 'GitHub アカウントを接続して、リポジトリの読み込みやコミットのプッシュを行います。',
        connect: 'GitHub に接続',
        connecting: '接続中...',
        disconnect: '切断',
        setupTitle: 'GitHub OAuth 設定が必要です',
        setupDesc: 'github.com/settings/developers で OAuth App を作成し、Settings > Secrets にキーを設定してください。',
        invalidSecretsMsg: 'Settings > Secrets の GITHUB_CLIENT_ID または GITHUB_CLIENT_SECRET が無効なようです。GitHub OAuth App の正しい値を入力してください。',
        callbackLabel: 'Authorization callback URL',
        secretsLabel: 'Settings > Secrets に設定する変数',
        popupBlocked: 'GitHub 接続のためポップアップを許可してください。',
        searchPlaceholder: 'リポジトリを検索...',
        noRepos: 'リポジトリが見つかりません。',
        newRepo: '新規リポジトリ',
        repoNamePlaceholder: 'my-project',
        repoDescPlaceholder: '説明（任意）',
        privateLabel: 'プライベートリポジトリ',
        createRepo: '作成',
        cancel: 'キャンセル',
        importRepo: '一括インポート',
        importing: '取込中...',
        pushTitle: 'コミットをプッシュ',
        commitPlaceholder: 'コミットメッセージ...',
        allFiles: '全ファイル',
        activeFileOnly: '現在のファイルのみ',
        pushButton: 'GitHub にプッシュ',
        pushing: '送信中...',
        viewCommit: 'GitHub でコミットを見る',
        filesTitle: 'リポジトリのファイル',
        openInEditor: '取込',
        emptyFolder: 'このフォルダは空です。',
        selectRepoHint: '左側のリポジトリを選択してファイル閲覧またはプッシュを行えます。',
        copied: 'コピー済',
        copy: 'コピー',
      },
    };
    return map[language];
  }, [language]);

  const stopPolling = () => {
    if (pollTimerRef.current !== null) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  };

  const loadRepos = useCallback(async () => {
    setLoadingRepos(true);
    setError(null);
    try {
      const resp = await fetch('/api/github/repos', { credentials: 'include' });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Failed to load repositories.');
      }
      setRepos(Array.isArray(data.repos) ? data.repos : []);
    } catch (err: any) {
      setError(err.message || 'Failed to load repositories.');
    } finally {
      setLoadingRepos(false);
    }
  }, []);

  const checkStatus = useCallback(async () => {
    setLoadingStatus(true);
    try {
      const resp = await fetch('/api/auth/status', { credentials: 'include' });
      if (!resp.ok) return;
      const data = await resp.json();
      setConfigured(Boolean(data.configured));
      setInvalidSecrets(Boolean(data.invalidSecrets));
      setConnected(Boolean(data.connected));
      setUser(data.user || null);
      if (data.connected) {
        void loadRepos();
      }
    } catch {
      // Ignore transient boot error
    } finally {
      setLoadingStatus(false);
    }
  }, [loadRepos]);

  useEffect(() => {
    void checkStatus();
  }, [checkStatus]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (!isTrustedOAuthOrigin(event.origin)) return;
      if (!popupRef.current || event.source !== popupRef.current) return;
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        stopPolling();
        popupRef.current = null;
        setConnecting(false);
        setError(null);
        void checkStatus();
      } else if (event.data?.type === 'OAUTH_AUTH_ERROR') {
        stopPolling();
        popupRef.current = null;
        setConnecting(false);
        setError(event.data.error || 'GitHub authentication failed.');
      }
    };
    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
      stopPolling();
    };
  }, [checkStatus]);

  const loadRepoContents = async (repo: GitHubRepo, subPath = '') => {
    setLoadingEntries(true);
    setError(null);
    setCurrentPath(subPath);
    try {
      const qs = new URLSearchParams();
      if (subPath) qs.set('path', subPath);
      if (repo.defaultBranch) qs.set('ref', repo.defaultBranch);
      const resp = await fetch(
        `/api/github/repos/${encodeURIComponent(repo.owner)}/${encodeURIComponent(repo.name)}/contents?${qs.toString()}`,
        { credentials: 'include' }
      );
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Failed to read repository contents.');
      setEntries(Array.isArray(data.items) ? data.items : []);
    } catch (err: any) {
      setError(err.message || 'Failed to read repository contents.');
    } finally {
      setLoadingEntries(false);
    }
  };

  const handleSelectRepo = (repo: GitHubRepo) => {
    setSelectedRepo(repo);
    setLastCommitUrl(null);
    setStatusMessage(null);
    void loadRepoContents(repo, '');
  };

  const handleConnect = async () => {
    setError(null);
    setConnecting(true);
    try {
      const response = await fetch('/api/auth/url', { credentials: 'include' });
      const data = await response.json();
      if (!response.ok || !data.url) {
        throw new Error(data.error || 'Failed to start GitHub OAuth.');
      }

      const popup = window.open(data.url, 'oauth_popup', 'width=600,height=700');
      if (!popup) {
        setConnecting(false);
        setError(copy.popupBlocked);
        return;
      }

      popupRef.current = popup;
      stopPolling();
      pollTimerRef.current = window.setInterval(async () => {
        if (!popup.closed) return;
        stopPolling();
        popupRef.current = null;
        setConnecting(false);
        try {
          const statusRes = await fetch('/api/auth/status', { credentials: 'include' });
          if (statusRes.ok) {
            const st = await statusRes.json();
            if (st.connected) {
              setConnected(true);
              setUser(st.user || null);
              void loadRepos();
            }
          }
        } catch {
          // Ignore transient close check error
        }
      }, 500);
    } catch (err: any) {
      setConnecting(false);
      setError(err.message || 'GitHub OAuth error.');
    }
  };

  const handleDisconnect = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    } catch {
      // Ignore logout network errors
    }
    setConnected(false);
    setUser(null);
    setRepos([]);
    setSelectedRepo(null);
    setEntries([]);
    setLastCommitUrl(null);
    setStatusMessage(null);
  };

  const handleImportSingleFile = async (entry: RepoEntry) => {
    if (!selectedRepo) return;
    setImportingFile(entry.path);
    setError(null);
    try {
      const qs = new URLSearchParams({ path: entry.path });
      if (selectedRepo.defaultBranch) qs.set('ref', selectedRepo.defaultBranch);
      const resp = await fetch(
        `/api/github/repos/${encodeURIComponent(selectedRepo.owner)}/${encodeURIComponent(selectedRepo.name)}/contents?${qs.toString()}`,
        { credentials: 'include' }
      );
      const data = await resp.json();
      if (!resp.ok || !data.file) throw new Error(data.error || 'Failed to read file.');
      onImportFiles([{ name: data.file.name, content: data.file.content }], true);
    } catch (err: any) {
      setError(err.message || 'Failed to import file.');
    } finally {
      setImportingFile(null);
    }
  };

  const handleImportEntireRepo = async () => {
    if (!selectedRepo) return;
    setImportingAll(true);
    setError(null);
    setStatusMessage(null);
    try {
      const resp = await fetch(
        `/api/github/repos/${encodeURIComponent(selectedRepo.owner)}/${encodeURIComponent(selectedRepo.name)}/import`,
        {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ branch: selectedRepo.defaultBranch }),
        }
      );
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Failed to import repository.');
      if (Array.isArray(data.files) && data.files.length > 0) {
        onImportFiles(data.files, true);
      } else {
        setStatusMessage(copy.emptyFolder);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to import repository.');
    } finally {
      setImportingAll(false);
    }
  };

  const handleCreateRepo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRepoName.trim() || creatingRepo) return;
    setCreatingRepo(true);
    setError(null);
    try {
      const resp = await fetch('/api/github/repos', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newRepoName.trim(),
          description: newRepoDesc.trim(),
          isPrivate: newRepoPrivate,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.repo) throw new Error(data.error || 'Failed to create repository.');
      setRepos((prev) => [data.repo, ...prev]);
      setShowNewRepoForm(false);
      setNewRepoName('');
      setNewRepoDesc('');
      handleSelectRepo(data.repo);
    } catch (err: any) {
      setError(err.message || 'Failed to create repository.');
    } finally {
      setCreatingRepo(false);
    }
  };

  const handlePush = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRepo || pushing) return;
    const filesToPush = pushScope === 'active' ? [activeFile] : workspaceFiles;
    setPushing(true);
    setError(null);
    setLastCommitUrl(null);
    setStatusMessage(null);
    try {
      const resp = await fetch(
        `/api/github/repos/${encodeURIComponent(selectedRepo.owner)}/${encodeURIComponent(selectedRepo.name)}/push`,
        {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            branch: selectedRepo.defaultBranch,
            commitMessage: commitMessage.trim() || 'Update from CodeFlow',
            files: filesToPush.map((f) => ({ name: f.name, content: f.content })),
          }),
        }
      );
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Push failed.');
      setLastCommitUrl(data.commitUrl || null);
      setStatusMessage(`${data.filesCount} file(s) → ${selectedRepo.fullName}@${data.branch}`);
      void loadRepoContents(selectedRepo, currentPath);
    } catch (err: any) {
      setError(err.message || 'Push failed.');
    } finally {
      setPushing(false);
    }
  };

  const filteredRepos = useMemo(() => {
    const q = repoQuery.trim().toLowerCase();
    if (!q) return repos;
    return repos.filter(
      (r) =>
        r.fullName.toLowerCase().includes(q) || r.description.toLowerCase().includes(q)
    );
  }, [repos, repoQuery]);

  const callbackUrl = `${window.location.origin}/auth/callback`;

  const handleCopyCallback = () => {
    navigator.clipboard.writeText(callbackUrl);
    setCopiedCallback(true);
    window.setTimeout(() => setCopiedCallback(false), 1800);
  };

  if (loadingStatus) {
    return (
      <div className="flex flex-1 items-center justify-center bg-neutral-50 dark:bg-slate-950">
        <Loader2 className="h-5 w-5 animate-spin text-cyan-600 dark:text-cyan-400" />
      </div>
    );
  }

  if (!connected) {
    return (
      <div className="flex-1 overflow-y-auto bg-neutral-50 dark:bg-slate-950 p-6 md:p-10">
        <div className="max-w-2xl mx-auto space-y-6">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              {copy.title}
            </h1>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              {copy.subtitle}
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <button
              type="button"
              disabled={connecting || !configured}
              onClick={() => void handleConnect()}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 dark:bg-cyan-500 px-5 py-2.5 text-sm font-medium text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-cyan-400 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {connecting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <GitBranch className="h-4 w-4" />
              )}
              {connecting ? copy.connecting : copy.connect}
            </button>

            {(error || invalidSecrets) && (
              <div className="flex items-start gap-2.5 rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 p-3 text-xs text-rose-800 dark:text-rose-200">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error || copy.invalidSecretsMsg}</span>
              </div>
            )}

            {(!configured || invalidSecrets) && (
              <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-3 text-xs text-slate-600 dark:text-slate-300">
                <p className="font-semibold text-slate-900 dark:text-slate-100">
                  {copy.setupTitle}
                </p>
                <p>{copy.setupDesc}</p>
                <div className="space-y-1">
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {copy.callbackLabel}
                  </span>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 truncate rounded-md border border-slate-200 dark:border-slate-700 bg-neutral-50 dark:bg-slate-950 px-3 py-2 font-mono text-[11px] text-slate-800 dark:text-slate-200">
                      {callbackUrl}
                    </code>
                    <button
                      type="button"
                      onClick={handleCopyCallback}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 px-3 py-2 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      {copiedCallback ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copiedCallback ? copy.copied : copy.copy}
                    </button>
                  </div>
                </div>
                <div className="space-y-1">
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {copy.secretsLabel}
                  </span>
                  <div className="flex flex-wrap gap-2 font-mono text-[11px]">
                    <span className="rounded border border-slate-200 dark:border-slate-700 bg-neutral-50 dark:bg-slate-950 px-2 py-1">
                      GITHUB_CLIENT_ID
                    </span>
                    <span className="rounded border border-slate-200 dark:border-slate-700 bg-neutral-50 dark:bg-slate-950 px-2 py-1">
                      GITHUB_CLIENT_SECRET
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  const parentPath = currentPath.includes('/')
    ? currentPath.split('/').slice(0, -1).join('/')
    : '';

  return (
    <div className="flex flex-1 flex-col min-h-0 overflow-hidden bg-neutral-50 dark:bg-slate-950">
      {/* Account Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          {user?.avatarUrl && (
            <img
              src={safeExternalUrl(user.avatarUrl)}
              alt={user.login}
              className="h-7 w-7 rounded-full border border-slate-200 dark:border-slate-700 object-cover"
            />
          )}
          <div className="min-w-0">
            <a
              href={safeExternalUrl(user?.htmlUrl)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-sm font-semibold text-slate-900 dark:text-slate-100 hover:text-cyan-600 dark:hover:text-cyan-400"
            >
              <span>@{user?.login}</span>
              <ExternalLink className="h-3 w-3" />
            </a>
            {user?.name && (
              <span className="ml-2 text-xs text-slate-500 dark:text-slate-400">
                {user.name}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadRepos()}
            disabled={loadingRepos}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingRepos ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => void handleDisconnect()}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            {copy.disconnect}
          </button>
        </div>
      </div>

      {/* Main Split */}
      <div className="flex flex-1 min-h-0 flex-col md:flex-row overflow-hidden">
        {/* Repo List */}
        <aside className="w-full md:w-80 shrink-0 border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col min-h-0 max-h-64 md:max-h-none">
          <div className="p-3 border-b border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center gap-2">
              <div className="relative flex-1 min-w-0">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={repoQuery}
                  onChange={(e) => setRepoQuery(e.target.value)}
                  placeholder={copy.searchPlaceholder}
                  className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-neutral-50 dark:bg-slate-950 pl-8 pr-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>
              <button
                type="button"
                onClick={() => setShowNewRepoForm((prev) => !prev)}
                className="inline-flex items-center gap-1 rounded-md bg-cyan-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-cyan-500 cursor-pointer shrink-0"
                title={copy.newRepo}
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            {showNewRepoForm && (
              <form
                onSubmit={handleCreateRepo}
                className="rounded-md border border-slate-200 dark:border-slate-700 bg-neutral-50 dark:bg-slate-950 p-2.5 space-y-2"
              >
                <input
                  type="text"
                  value={newRepoName}
                  onChange={(e) => setNewRepoName(e.target.value)}
                  placeholder={copy.repoNamePlaceholder}
                  className="w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
                <input
                  type="text"
                  value={newRepoDesc}
                  onChange={(e) => setNewRepoDesc(e.target.value)}
                  placeholder={copy.repoDescPlaceholder}
                  className="w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
                <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newRepoPrivate}
                    onChange={(e) => setNewRepoPrivate(e.target.checked)}
                  />
                  {copy.privateLabel}
                </label>
                <div className="flex justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowNewRepoForm(false)}
                    className="rounded border border-slate-300 dark:border-slate-700 px-2.5 py-1 text-[11px] text-slate-600 dark:text-slate-300 cursor-pointer"
                  >
                    {copy.cancel}
                  </button>
                  <button
                    type="submit"
                    disabled={creatingRepo || !newRepoName.trim()}
                    className="inline-flex items-center gap-1 rounded bg-cyan-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-cyan-500 disabled:opacity-50 cursor-pointer"
                  >
                    {creatingRepo && <Loader2 className="h-3 w-3 animate-spin" />}
                    {copy.createRepo}
                  </button>
                </div>
              </form>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {loadingRepos ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
              </div>
            ) : filteredRepos.length === 0 ? (
              <p className="p-4 text-center text-xs text-slate-500 dark:text-slate-400">
                {copy.noRepos}
              </p>
            ) : (
              filteredRepos.map((repo) => {
                const active = selectedRepo?.id === repo.id;
                return (
                  <button
                    key={repo.id}
                    type="button"
                    onClick={() => handleSelectRepo(repo)}
                    className={`w-full rounded-md px-3 py-2 text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-cyan-50 dark:bg-cyan-950/50 text-cyan-950 dark:text-cyan-100'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      {repo.private ? (
                        <Lock className="h-3 w-3 shrink-0 text-slate-400" />
                      ) : (
                        <Globe className="h-3 w-3 shrink-0 text-slate-400" />
                      )}
                      <span className="text-xs font-medium truncate">{repo.fullName}</span>
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                      {repo.language && <span>{repo.language}</span>}
                      <span className="inline-flex items-center gap-0.5 tabular-nums">
                        <Star className="h-2.5 w-2.5" />
                        {repo.stars}
                      </span>
                      <span className="font-mono truncate">{repo.defaultBranch}</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Selected Repo Detail */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {error && (
            <div className="flex items-start gap-2.5 rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 p-3 text-xs text-rose-800 dark:text-rose-200">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {!selectedRepo ? (
            <div className="flex h-full min-h-[240px] items-center justify-center text-sm text-slate-500 dark:text-slate-400 text-center">
              {copy.selectRepoHint}
            </div>
          ) : (
            <div className="max-w-3xl space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <a
                    href={safeExternalUrl(selectedRepo.htmlUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-lg font-semibold text-slate-900 dark:text-slate-100 hover:text-cyan-600 dark:hover:text-cyan-400"
                  >
                    <span>{selectedRepo.fullName}</span>
                    <ExternalLink className="h-4 w-4" />
                  </a>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono">
                    {selectedRepo.defaultBranch}
                    {selectedRepo.description ? ` · ${selectedRepo.description}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={importingAll}
                  onClick={() => void handleImportEntireRepo()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-100 hover:border-cyan-500 disabled:opacity-50 cursor-pointer"
                >
                  {importingAll ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Download className="h-3.5 w-3.5" />
                  )}
                  {importingAll ? copy.importing : copy.importRepo}
                </button>
              </div>

              {/* Commit & Push Form */}
              <form
                onSubmit={handlePush}
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
                    <GitCommitHorizontal className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
                    {copy.pushTitle}
                  </h2>
                  <div className="flex items-center gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => setPushScope('all')}
                      className={`rounded px-2 py-0.5 cursor-pointer transition-colors ${
                        pushScope === 'all'
                          ? 'bg-cyan-50 dark:bg-cyan-950/60 text-cyan-800 dark:text-cyan-300 font-medium'
                          : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {copy.allFiles} ({workspaceFiles.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setPushScope('active')}
                      className={`rounded px-2 py-0.5 cursor-pointer transition-colors ${
                        pushScope === 'active'
                          ? 'bg-cyan-50 dark:bg-cyan-950/60 text-cyan-800 dark:text-cyan-300 font-medium'
                          : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {copy.activeFileOnly}
                    </button>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={commitMessage}
                    onChange={(e) => setCommitMessage(e.target.value)}
                    placeholder={copy.commitPlaceholder}
                    className="flex-1 min-w-0 rounded-md border border-slate-300 dark:border-slate-700 bg-neutral-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                  <button
                    type="submit"
                    disabled={pushing}
                    className="inline-flex items-center justify-center gap-1.5 rounded-md bg-cyan-600 px-4 py-2 text-xs font-medium text-white hover:bg-cyan-500 disabled:opacity-50 cursor-pointer shrink-0"
                  >
                    {pushing ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    {pushing ? copy.pushing : copy.pushButton}
                  </button>
                </div>

                {statusMessage && (
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-700 dark:text-emerald-400">
                    <span>{statusMessage}</span>
                    {lastCommitUrl && (
                      <a
                        href={safeExternalUrl(lastCommitUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 underline hover:opacity-80"
                      >
                        {copy.viewCommit}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                )}
              </form>

              {/* File Explorer */}
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
                <div className="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    {currentPath && (
                      <button
                        type="button"
                        onClick={() => void loadRepoContents(selectedRepo, parentPath)}
                        className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                        aria-label="Back"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {copy.filesTitle}
                      {currentPath ? ` / ${currentPath}` : ''}
                    </span>
                  </div>
                </div>

                {loadingEntries ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
                  </div>
                ) : entries.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                    {copy.emptyFolder}
                  </div>
                ) : (
                  <div className="divide-y divide-slate-200 dark:divide-slate-800">
                    {entries.map((entry) => (
                      <div
                        key={entry.path}
                        className="flex items-center justify-between gap-3 px-4 py-2 text-xs hover:bg-neutral-50 dark:hover:bg-slate-800/40"
                      >
                        {entry.type === 'dir' ? (
                          <button
                            type="button"
                            onClick={() => void loadRepoContents(selectedRepo, entry.path)}
                            className="flex items-center gap-2 min-w-0 text-left font-medium text-slate-800 dark:text-slate-200 hover:text-cyan-600 dark:hover:text-cyan-400 cursor-pointer"
                          >
                            <Folder className="h-4 w-4 shrink-0 text-cyan-600 dark:text-cyan-400" />
                            <span className="truncate">{entry.name}</span>
                          </button>
                        ) : (
                          <>
                            <div className="flex items-center gap-2 min-w-0 text-slate-700 dark:text-slate-300">
                              <FileCode className="h-4 w-4 shrink-0 text-slate-400" />
                              <span className="truncate font-mono">{entry.name}</span>
                            </div>
                            <button
                              type="button"
                              disabled={importingFile === entry.path}
                              onClick={() => void handleImportSingleFile(entry)}
                              className="inline-flex items-center gap-1 rounded border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:border-cyan-500 disabled:opacity-50 cursor-pointer shrink-0"
                            >
                              {importingFile === entry.path && (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              )}
                              {copy.openInEditor}
                            </button>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
