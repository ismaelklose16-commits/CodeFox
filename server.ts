import crypto from 'node:crypto';
import path from 'node:path';
import express from 'express';
import cookieParser from 'cookie-parser';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import {
  SESSION_COOKIE_NAME,
  STATE_COOKIE_NAME,
  consumeOAuthState,
  createOAuthState,
  deleteSession,
  getRedirectUri,
  getSession,
  isAllowedRequestOrigin,
  renderOAuthCallbackHtml,
  saveSession,
  type GitHubUserSummary,
} from './server/oauthHelpers.ts';

dotenv.config();

const GITHUB_AUTHORIZE_URL = 'https://github.com/login/oauth/authorize';
const GITHUB_TOKEN_URL = 'https://github.com/login/oauth/access_token';
const GITHUB_API_BASE = 'https://api.github.com';
const GITHUB_SCOPE = 'read:user repo';

const BASE_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true, // Required for SameSite=None
  sameSite: 'none' as const, // Required inside the AI Studio cross-origin iframe
  path: '/',
};

const STATE_COOKIE_BASE = {
  httpOnly: true,
  secure: true,
  sameSite: 'none' as const,
  path: '/auth/callback',
};

const SLUG_RE = /^[a-zA-Z0-9._-]+$/;
const IMPORT_TEXT_EXTENSIONS = new Set([
  'html',
  'htm',
  'css',
  'scss',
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
  'rs',
  'go',
  'java',
  'c',
  'cpp',
  'h',
]);

function isSafeRepoPath(filePath: string): boolean {
  if (!filePath || filePath.length > 300) return false;
  if (filePath.startsWith('/') || filePath.includes('\\') || filePath.includes('\0')) return false;
  const parts = filePath.split('/');
  return parts.every((seg) => seg.length > 0 && seg !== '.' && seg !== '..');
}

function isImportableRepoTextFile(filePath: string): boolean {
  const lower = filePath.toLowerCase();
  if (
    lower.includes('node_modules/') ||
    lower.includes('.git/') ||
    lower.includes('dist/') ||
    lower.includes('build/') ||
    lower.endsWith('package-lock.json') ||
    lower.endsWith('bun.lock') ||
    lower.endsWith('yarn.lock')
  ) {
    return false;
  }
  const base = lower.split('/').pop() || '';
  const ext = base.includes('.') ? base.split('.').pop() || '' : '';
  return IMPORT_TEXT_EXTENSIONS.has(ext) || base === 'dockerfile' || base === 'makefile';
}

function encodeGitHubPath(rawPath: string): string {
  return rawPath
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/');
}

async function githubFetch(
  accessToken: string,
  endpoint: string,
  options: RequestInit = {}
): Promise<Response> {
  return fetch(`${GITHUB_API_BASE}${endpoint}`, {
    ...options,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${accessToken}`,
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'CodeFlow-Studio',
      ...(options.headers || {}),
    },
  });
}

async function fetchGitHubUser(accessToken: string): Promise<GitHubUserSummary> {
  const resp = await githubFetch(accessToken, '/user');
  if (!resp.ok) {
    throw new Error(`GitHub user fetch failed (${resp.status})`);
  }
  const data = (await resp.json()) as {
    login: string;
    name?: string | null;
    avatar_url: string;
    html_url: string;
  };
  return {
    login: data.login,
    name: data.name ?? null,
    avatarUrl: data.avatar_url,
    htmlUrl: data.html_url,
  };
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const mediaBetaAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    timeout: 300_000,
    headers: { 'User-Agent': 'aistudio-build' },
  },
});

function extractFullOutputText(interaction: any): string {
  let fullText = '';
  for (const step of interaction?.steps ?? []) {
    if (step?.type === 'model_output') {
      for (const block of step.content ?? []) {
        if (block?.type === 'text' && block.text) {
          fullText += block.text;
        }
      }
    }
  }
  return fullText || interaction?.output_text || '';
}

function extractThoughtSummaries(interaction: any): string[] {
  const thoughts: string[] = [];
  for (const step of interaction?.steps ?? []) {
    if (step?.type === 'thought' && Array.isArray(step.summary)) {
      const text = step.summary
        .filter((c: any) => c?.type === 'text' && c.text)
        .map((c: any) => c.text)
        .join('');
      if (text.trim()) {
        thoughts.push(text.trim());
      }
    }
  }
  return thoughts;
}

function extractSearchQueries(interaction: any): string[] {
  const queries: string[] = [];
  for (const step of interaction?.steps ?? []) {
    if (step?.type === 'google_search_call') {
      const args = step.arguments;
      if (Array.isArray(args?.queries)) {
        for (const q of args.queries) {
          if (typeof q === 'string' && q.trim()) queries.push(q.trim());
        }
      } else if (typeof args?.query === 'string' && args.query.trim()) {
        queries.push(args.query.trim());
      }
    }
  }
  return Array.from(new Set(queries));
}

function extractUrlCitations(interaction: any): Array<{ url: string; title?: string }> {
  const byUrl = new Map<string, { url: string; title?: string }>();
  for (const step of interaction?.steps ?? []) {
    if (step?.type === 'model_output') {
      for (const block of step.content ?? []) {
        if (block?.type === 'text') {
          for (const ann of block.annotations ?? []) {
            if (ann?.type === 'url_citation' && ann.url && !byUrl.has(ann.url)) {
              byUrl.set(ann.url, { url: ann.url, title: ann.title });
            }
          }
        }
      }
    } else if (step?.type === 'google_search_result' && Array.isArray(step.result)) {
      for (const r of step.result) {
        if (r?.url && !byUrl.has(r.url)) {
          byUrl.set(r.url, { url: r.url, title: r.title });
        }
      }
    }
  }
  return Array.from(byUrl.values());
}

function extractOutputImages(interaction: any): Array<{ data: string; mimeType: string }> {
  const images: Array<{ data: string; mimeType: string }> = [];
  for (const step of interaction?.steps ?? []) {
    if (step?.type === 'model_output') {
      for (const block of step.content ?? []) {
        if (block?.type === 'image' && block.data) {
          images.push({
            data: block.data,
            mimeType: block.mime_type || 'image/png',
          });
        }
      }
    }
  }
  return images;
}

function extractMapsPlaces(interaction: any): Array<{
  name?: string;
  url: string;
  reviewSnippets?: string[];
}> {
  const placesByUrl = new Map<
    string,
    { name?: string; url: string; reviewSnippets?: string[] }
  >();

  const normalizeSnippets = (snippets: unknown): string[] | undefined => {
    if (!Array.isArray(snippets)) return undefined;
    const cleaned = snippets
      .map((s: any) => {
        if (typeof s === 'string') return s;
        if (s && typeof s === 'object') return s.text || s.content || s.snippet || '';
        return '';
      })
      .filter((s: string) => s.trim().length > 0);
    return cleaned.length > 0 ? cleaned : undefined;
  };

  for (const step of interaction?.steps ?? []) {
    if (step?.type === 'google_maps_result') {
      const results = Array.isArray(step.result) ? step.result : [];
      for (const res of results) {
        for (const place of res?.places ?? []) {
          if (place?.url) {
            placesByUrl.set(place.url, {
              name: place.name,
              url: place.url,
              reviewSnippets: normalizeSnippets(place.review_snippets),
            });
          }
        }
      }
    } else if (step?.type === 'model_output') {
      for (const block of step.content ?? []) {
        if (block?.type === 'text') {
          for (const ann of block.annotations ?? []) {
            if (ann?.type === 'place_citation' && ann.url && !placesByUrl.has(ann.url)) {
              placesByUrl.set(ann.url, {
                name: ann.name,
                url: ann.url,
                reviewSnippets: normalizeSnippets(ann.review_snippets),
              });
            } else if (ann?.type === 'url_citation' && ann.url && !placesByUrl.has(ann.url)) {
              placesByUrl.set(ann.url, {
                name: ann.title,
                url: ann.url,
              });
            }
          }
        }
      }
    }
  }

  return Array.from(placesByUrl.values());
}

function stripMarkdownCodeFence(text: string): string {
  const match = text.match(/```(?:[a-zA-Z0-9_-]+)?\s*\n([\s\S]*?)```/);
  return match ? match[1].trim() : text.trim();
}

function formatApiError(
  error: any,
  fallback: string,
  uiLanguage?: string
): { status: number; message: string; code: string } {
  const rawMessage = String(error?.message || error || fallback);
  const status =
    error?.status === 429 || rawMessage.includes('429') || rawMessage.includes('RESOURCE_EXHAUSTED')
      ? 429
      : error?.status === 403 || rawMessage.includes('403') || rawMessage.includes('PERMISSION_DENIED')
        ? 403
        : error?.status === 404 || rawMessage.includes('404') || rawMessage.includes('NOT_FOUND')
          ? 404
          : error?.status === 400 || rawMessage.includes('400')
            ? 400
            : 500;

  if (status === 429) {
    const messages: Record<string, string> = {
      fr: 'Quota dépassé (429) : cette fonctionnalité nécessite une clé API avec facturation activée dans Settings > Secrets (ou attendez la réinitialisation du quota).',
      en: 'Quota exceeded (429): this feature requires a billing-enabled API key in Settings > Secrets (or wait for your quota to reset).',
      es: 'Cuota superada (429): esta función requiere una clave API con facturación activada en Settings > Secrets.',
      de: 'Kontingent überschritten (429): Diese Funktion erfordert einen API-Schlüssel mit aktivierter Abrechnung unter Settings > Secrets.',
      pt: 'Cota excedida (429): este recurso requer uma chave API com faturamento ativado em Settings > Secrets.',
      ja: 'クォータ超過 (429): この機能は Settings > Secrets で課金が有効な API キーが必要です。',
    };
    return {
      status: 429,
      code: 'QUOTA_EXCEEDED',
      message: messages[uiLanguage || 'fr'] || messages.fr,
    };
  }

  if (status === 403) {
    const messages: Record<string, string> = {
      fr: 'Accès refusé (403) : vérifiez votre clé API dans Settings > Secrets.',
      en: 'Permission denied (403): check your API key in Settings > Secrets.',
      es: 'Acceso denegado (403): revisa tu clave API en Settings > Secrets.',
      de: 'Zugriff verweigert (403): Prüfe deinen API-Schlüssel unter Settings > Secrets.',
      pt: 'Permissão negada (403): verifique sua chave API em Settings > Secrets.',
      ja: '権限エラー (403): Settings > Secrets で API キーを確認してください。',
    };
    return {
      status: 403,
      code: 'PERMISSION_DENIED',
      message: messages[uiLanguage || 'fr'] || messages.fr,
    };
  }

  return { status, code: 'API_ERROR', message: rawMessage.slice(0, 320) };
}

function logRouteError(route: string, status: number, error: any): void {
  const shortMsg = String(error?.message || error || 'Unknown error').split('\n')[0].slice(0, 200);
  console.warn(`[${route}] HTTP ${status}: ${shortMsg}`);
}

function getLanguageName(code?: string): string {
  const map: Record<string, string> = {
    fr: 'French',
    en: 'English',
    es: 'Spanish',
    de: 'German',
    pt: 'Portuguese',
    ja: 'Japanese',
  };
  return map[code || 'fr'] || 'French';
}

async function startServer() {
  const app = express();
  // Trust Nginx reverse proxy so X-Forwarded-Proto: https enables Secure cookies
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '10mb' }));
  app.use(cookieParser());

  // =========================================================================
  // GitHub OAuth 2.0 Popup Flow & Authenticated Proxy API
  // =========================================================================

  const getGitHubCredentials = () => {
    const clientId = (process.env['GITHUB_CLIENT_ID'] || '').trim();
    const clientSecret = (process.env['GITHUB_CLIENT_SECRET'] || '').trim();
    const hasBoth = Boolean(clientId && clientSecret);
    const looksValid =
      clientId.length >= 12 &&
      !/\s/.test(clientId) &&
      clientSecret.length >= 16 &&
      !/\s/.test(clientSecret);
    return { clientId, clientSecret, hasBoth, looksValid };
  };

  app.get('/api/auth/url', (_req, res) => {
    const { clientId, hasBoth, looksValid } = getGitHubCredentials();
    if (!hasBoth) {
      res.status(500).json({
        error: 'GITHUB_CLIENT_ID ou GITHUB_CLIENT_SECRET manquant dans Settings > Secrets.',
        configured: false,
      });
      return;
    }
    if (!looksValid) {
      res.status(400).json({
        error:
          'GITHUB_CLIENT_ID ou GITHUB_CLIENT_SECRET semble invalide dans Settings > Secrets. Copiez les vraies clés depuis votre OAuth App sur github.com/settings/developers.',
        configured: false,
        invalidSecrets: true,
      });
      return;
    }

    const { state, nonce } = createOAuthState();
    res.cookie(STATE_COOKIE_NAME, nonce, {
      ...STATE_COOKIE_BASE,
      maxAge: 10 * 60 * 1000,
    });

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: getRedirectUri('/auth/callback'),
      response_type: 'code',
      scope: GITHUB_SCOPE,
      state,
    });

    res.json({ url: `${GITHUB_AUTHORIZE_URL}?${params.toString()}` });
  });

  // Register both with and without trailing slash
  app.get(['/auth/callback', '/auth/callback/'], async (req, res) => {
    const error = typeof req.query['error'] === 'string' ? req.query['error'] : undefined;
    const code = typeof req.query['code'] === 'string' ? req.query['code'] : undefined;
    const state = typeof req.query['state'] === 'string' ? req.query['state'] : undefined;
    const stateNonce = req.cookies?.[STATE_COOKIE_NAME] as string | undefined;

    res.clearCookie(STATE_COOKIE_NAME, STATE_COOKIE_BASE);

    if (error || !code || !consumeOAuthState(state, stateNonce)) {
      res
        .status(400)
        .type('html')
        .send(renderOAuthCallbackHtml(false, error || 'Invalid OAuth state'));
      return;
    }

    try {
      const { clientId, clientSecret } = getGitHubCredentials();
      if (!clientId || !clientSecret) {
        throw new Error('GitHub OAuth credentials missing on server');
      }

      const tokenResp = await fetch(GITHUB_TOKEN_URL, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          client_id: clientId,
          client_secret: clientSecret,
          code,
          redirect_uri: getRedirectUri('/auth/callback'),
        }),
      });

      const tokenData = (await tokenResp.json()) as {
        access_token?: string;
        error?: string;
        error_description?: string;
      };
      if (!tokenResp.ok || !tokenData.access_token) {
        throw new Error(tokenData.error_description || tokenData.error || 'Token exchange failed');
      }

      const user = await fetchGitHubUser(tokenData.access_token);
      const sessionId = crypto.randomBytes(32).toString('hex');
      saveSession(sessionId, tokenData.access_token, user);

      res.cookie(SESSION_COOKIE_NAME, sessionId, {
        ...BASE_COOKIE_OPTIONS,
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });
      res.type('html').send(renderOAuthCallbackHtml(true));
    } catch (err: any) {
      const reason = String(err?.message || 'Token exchange failed').slice(0, 160);
      logRouteError('/auth/callback', 500, err);
      // Avoid 502/503/504 (intercepted by AI Studio Nginx warmup.html)
      res.status(500).type('html').send(renderOAuthCallbackHtml(false, reason));
    }
  });

  app.get('/api/auth/status', (req, res) => {
    const { hasBoth, looksValid } = getGitHubCredentials();
    const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
    const session = getSession(sid);
    res.json({
      configured: hasBoth && looksValid,
      invalidSecrets: hasBoth && !looksValid,
      connected: Boolean(session),
      user: session?.user ?? null,
    });
  });

  app.post('/api/auth/logout', (req, res) => {
    if (!isAllowedRequestOrigin(req.headers.origin)) {
      res.status(403).json({ error: 'Forbidden origin' });
      return;
    }
    const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
    deleteSession(sid);
    res.clearCookie(SESSION_COOKIE_NAME, BASE_COOKIE_OPTIONS);
    res.json({ ok: true });
  });

  app.get('/api/github/repos', async (req, res) => {
    const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
    const session = getSession(sid);
    if (!session) {
      res.status(401).json({ error: 'Not authenticated with GitHub.' });
      return;
    }

    try {
      const ghResp = await githubFetch(
        session.accessToken,
        '/user/repos?sort=updated&per_page=50&affiliation=owner,collaborator'
      );
      if (!ghResp.ok) {
        res.status(ghResp.status).json({ error: `GitHub API error (${ghResp.status}).` });
        return;
      }
      const data = (await ghResp.json()) as any[];
      const repos = data.map((r) => ({
        id: r.id,
        name: r.name,
        fullName: r.full_name,
        owner: r.owner?.login || '',
        description: r.description || '',
        private: Boolean(r.private),
        defaultBranch: r.default_branch || 'main',
        language: r.language || null,
        stars: typeof r.stargazers_count === 'number' ? r.stargazers_count : 0,
        htmlUrl: r.html_url,
        updatedAt: r.updated_at,
      }));
      res.json({ repos });
    } catch (err: any) {
      logRouteError('/api/github/repos', 500, err);
      res.status(500).json({ error: 'Failed to load GitHub repositories.' });
    }
  });

  app.post('/api/github/repos', async (req, res) => {
    if (!isAllowedRequestOrigin(req.headers.origin)) {
      res.status(403).json({ error: 'Forbidden origin' });
      return;
    }
    const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
    const session = getSession(sid);
    if (!session) {
      res.status(401).json({ error: 'Not authenticated with GitHub.' });
      return;
    }

    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const description =
      typeof req.body?.description === 'string' ? req.body.description.trim().slice(0, 250) : '';
    const isPrivate = Boolean(req.body?.isPrivate);

    if (!name || !SLUG_RE.test(name)) {
      res.status(400).json({ error: 'Invalid repository name.' });
      return;
    }

    try {
      const ghResp = await githubFetch(session.accessToken, '/user/repos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          description,
          private: isPrivate,
          auto_init: true,
        }),
      });
      const data = (await ghResp.json()) as any;
      if (!ghResp.ok) {
        res.status(ghResp.status).json({ error: data?.message || 'Failed to create repository.' });
        return;
      }
      res.status(201).json({
        repo: {
          id: data.id,
          name: data.name,
          fullName: data.full_name,
          owner: data.owner?.login || '',
          description: data.description || '',
          private: Boolean(data.private),
          defaultBranch: data.default_branch || 'main',
          language: data.language || null,
          stars: 0,
          htmlUrl: data.html_url,
          updatedAt: data.updated_at,
        },
      });
    } catch (err: any) {
      logRouteError('POST /api/github/repos', 500, err);
      res.status(500).json({ error: 'Failed to create GitHub repository.' });
    }
  });

  app.get('/api/github/repos/:owner/:repo/contents', async (req, res) => {
    const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
    const session = getSession(sid);
    if (!session) {
      res.status(401).json({ error: 'Not authenticated with GitHub.' });
      return;
    }

    const owner = req.params.owner || '';
    const repo = req.params.repo || '';
    const subPath = typeof req.query['path'] === 'string' ? req.query['path'].trim() : '';
    const ref = typeof req.query['ref'] === 'string' ? req.query['ref'].trim() : '';

    if (!SLUG_RE.test(owner) || !SLUG_RE.test(repo)) {
      res.status(400).json({ error: 'Invalid repository identifier.' });
      return;
    }
    if (subPath && !isSafeRepoPath(subPath)) {
      res.status(400).json({ error: 'Invalid file path.' });
      return;
    }

    try {
      const encodedPath = subPath ? `/${encodeGitHubPath(subPath)}` : '';
      const query = ref ? `?ref=${encodeURIComponent(ref)}` : '';
      const ghResp = await githubFetch(
        session.accessToken,
        `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents${encodedPath}${query}`
      );
      if (!ghResp.ok) {
        if (ghResp.status === 404) {
          res.json({ items: [] });
          return;
        }
        res.status(ghResp.status).json({ error: `GitHub contents error (${ghResp.status}).` });
        return;
      }
      const data = (await ghResp.json()) as any;
      if (Array.isArray(data)) {
        const items = data
          .map((item) => ({
            name: item.name,
            path: item.path,
            type: item.type === 'dir' ? 'dir' : 'file',
            size: typeof item.size === 'number' ? item.size : 0,
            sha: item.sha,
          }))
          .sort((a, b) =>
            a.type === b.type ? a.name.localeCompare(b.name) : a.type === 'dir' ? -1 : 1
          );
        res.json({ type: 'dir', items });
        return;
      }

      if (data?.type === 'file' && typeof data.content === 'string') {
        const content = Buffer.from(data.content.replace(/\n/g, ''), 'base64').toString('utf8');
        res.json({
          type: 'file',
          file: { name: data.path || data.name, content, sha: data.sha },
        });
        return;
      }

      res.status(400).json({ error: 'Unsupported GitHub entry type.' });
    } catch (err: any) {
      logRouteError('/api/github/repos/:owner/:repo/contents', 500, err);
      res.status(500).json({ error: 'Failed to read repository contents.' });
    }
  });

  app.post('/api/github/repos/:owner/:repo/import', async (req, res) => {
    if (!isAllowedRequestOrigin(req.headers.origin)) {
      res.status(403).json({ error: 'Forbidden origin' });
      return;
    }
    const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
    const session = getSession(sid);
    if (!session) {
      res.status(401).json({ error: 'Not authenticated with GitHub.' });
      return;
    }

    const owner = req.params.owner || '';
    const repo = req.params.repo || '';
    const branch =
      typeof req.body?.branch === 'string' && req.body.branch.trim()
        ? req.body.branch.trim()
        : 'main';

    if (!SLUG_RE.test(owner) || !SLUG_RE.test(repo)) {
      res.status(400).json({ error: 'Invalid repository identifier.' });
      return;
    }

    try {
      const treeResp = await githubFetch(
        session.accessToken,
        `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/trees/${encodeURIComponent(branch)}?recursive=1`
      );
      if (!treeResp.ok) {
        res.status(treeResp.status).json({ error: `Failed to read repo tree (${treeResp.status}).` });
        return;
      }
      const treeData = (await treeResp.json()) as {
        tree?: Array<{ path: string; type: string; size?: number; sha: string }>;
      };
      const allBlobs = (treeData.tree || []).filter(
        (entry) =>
          entry.type === 'blob' &&
          isSafeRepoPath(entry.path) &&
          isImportableRepoTextFile(entry.path) &&
          (entry.size ?? 0) <= 150_000
      );

      const MAX_IMPORT_FILES = 25;
      const selected = allBlobs.slice(0, MAX_IMPORT_FILES);
      const imported: Array<{ name: string; content: string }> = [];

      for (const blob of selected) {
        const blobResp = await githubFetch(
          session.accessToken,
          `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/blobs/${encodeURIComponent(blob.sha)}`
        );
        if (!blobResp.ok) continue;
        const blobData = (await blobResp.json()) as { content?: string; encoding?: string };
        if (blobData.encoding === 'base64' && typeof blobData.content === 'string') {
          imported.push({
            name: blob.path,
            content: Buffer.from(blobData.content.replace(/\n/g, ''), 'base64').toString('utf8'),
          });
        }
      }

      res.json({
        files: imported,
        skippedCount: Math.max(0, allBlobs.length - selected.length),
        branch,
      });
    } catch (err: any) {
      logRouteError('/api/github/repos/:owner/:repo/import', 500, err);
      res.status(500).json({ error: 'Failed to import repository files.' });
    }
  });

  app.post('/api/github/repos/:owner/:repo/push', async (req, res) => {
    if (!isAllowedRequestOrigin(req.headers.origin)) {
      res.status(403).json({ error: 'Forbidden origin' });
      return;
    }
    const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
    const session = getSession(sid);
    if (!session) {
      res.status(401).json({ error: 'Not authenticated with GitHub.' });
      return;
    }

    const owner = req.params.owner || '';
    const repo = req.params.repo || '';
    const branch =
      typeof req.body?.branch === 'string' && req.body.branch.trim()
        ? req.body.branch.trim()
        : 'main';
    const commitMessage =
      typeof req.body?.commitMessage === 'string' && req.body.commitMessage.trim()
        ? req.body.commitMessage.trim().slice(0, 200)
        : 'Update files from CodeFlow';
    const rawFiles = Array.isArray(req.body?.files) ? req.body.files : [];

    if (!SLUG_RE.test(owner) || !SLUG_RE.test(repo)) {
      res.status(400).json({ error: 'Invalid repository identifier.' });
      return;
    }

    const validFiles: Array<{ name: string; content: string }> = [];
    for (const f of rawFiles.slice(0, 50)) {
      if (f && typeof f.name === 'string' && typeof f.content === 'string') {
        const cleaned = f.name.trim().replace(/^\.\//, '');
        if (isSafeRepoPath(cleaned)) {
          validFiles.push({ name: cleaned, content: f.content });
        }
      }
    }

    if (validFiles.length === 0) {
      res.status(400).json({ error: 'No valid files provided to commit.' });
      return;
    }

    const repoPrefix = `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;

    try {
      // Atomic single commit via Git Data API
      const refResp = await githubFetch(
        session.accessToken,
        `${repoPrefix}/git/ref/heads/${encodeURIComponent(branch)}`
      );

      if (!refResp.ok) {
        // Fallback for empty repository: seed files using Contents API
        let lastUrl = `https://github.com/${owner}/${repo}`;
        for (const f of validFiles) {
          const putResp = await githubFetch(
            session.accessToken,
            `${repoPrefix}/contents/${encodeGitHubPath(f.name)}`,
            {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                message: commitMessage,
                content: Buffer.from(f.content, 'utf8').toString('base64'),
                branch,
              }),
            }
          );
          if (!putResp.ok) {
            const errBody = (await putResp.json().catch(() => ({}))) as any;
            res
              .status(putResp.status)
              .json({ error: errBody?.message || `Failed to push ${f.name}.` });
            return;
          }
          const putData = (await putResp.json()) as any;
          if (putData?.commit?.html_url) {
            lastUrl = putData.commit.html_url;
          }
        }
        res.json({ commitUrl: lastUrl, filesCount: validFiles.length, branch });
        return;
      }

      const refData = (await refResp.json()) as { object: { sha: string } };
      const latestCommitSha = refData.object.sha;

      const commitResp = await githubFetch(
        session.accessToken,
        `${repoPrefix}/git/commits/${latestCommitSha}`
      );
      if (!commitResp.ok) {
        res.status(commitResp.status).json({ error: 'Failed to inspect latest commit.' });
        return;
      }
      const commitData = (await commitResp.json()) as { tree: { sha: string } };

      const treeEntries: Array<{
        path: string;
        mode: '100644';
        type: 'blob';
        sha: string;
      }> = [];

      for (const f of validFiles) {
        const blobResp = await githubFetch(session.accessToken, `${repoPrefix}/git/blobs`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            content: Buffer.from(f.content, 'utf8').toString('base64'),
            encoding: 'base64',
          }),
        });
        if (!blobResp.ok) {
          res.status(blobResp.status).json({ error: `Failed to upload ${f.name}.` });
          return;
        }
        const blobData = (await blobResp.json()) as { sha: string };
        treeEntries.push({ path: f.name, mode: '100644', type: 'blob', sha: blobData.sha });
      }

      const newTreeResp = await githubFetch(session.accessToken, `${repoPrefix}/git/trees`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          base_tree: commitData.tree.sha,
          tree: treeEntries,
        }),
      });
      if (!newTreeResp.ok) {
        res.status(newTreeResp.status).json({ error: 'Failed to create Git tree.' });
        return;
      }
      const newTree = (await newTreeResp.json()) as { sha: string };

      const newCommitResp = await githubFetch(session.accessToken, `${repoPrefix}/git/commits`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: commitMessage,
          tree: newTree.sha,
          parents: [latestCommitSha],
        }),
      });
      if (!newCommitResp.ok) {
        res.status(newCommitResp.status).json({ error: 'Failed to create Git commit.' });
        return;
      }
      const newCommit = (await newCommitResp.json()) as { sha: string; html_url?: string };

      const updateRefResp = await githubFetch(
        session.accessToken,
        `${repoPrefix}/git/refs/heads/${encodeURIComponent(branch)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sha: newCommit.sha }),
        }
      );
      if (!updateRefResp.ok) {
        res.status(updateRefResp.status).json({ error: 'Failed to update branch ref.' });
        return;
      }

      res.json({
        commitSha: newCommit.sha,
        commitUrl:
          newCommit.html_url || `https://github.com/${owner}/${repo}/commit/${newCommit.sha}`,
        filesCount: validFiles.length,
        branch,
      });
    } catch (err: any) {
      logRouteError('/api/github/repos/:owner/:repo/push', 500, err);
      res.status(500).json({ error: 'Failed to push commit to GitHub.' });
    }
  });

  // 1. AI Coding Chat (gemini-helium with low thinking for fast, responsive code generation)
  app.post('/api/ai/chat', async (req, res) => {
    try {
      const { messages, currentCode, language, fileName, uiLanguage, useSearch } = req.body;
      if (!Array.isArray(messages) || messages.length === 0) {
        res.status(400).json({ error: 'Messages array is required.' });
        return;
      }

      const responseLang = getLanguageName(uiLanguage);
      const systemInstruction = `You are CodeFlow, a senior software engineering assistant and pair programmer.
Always reply in ${responseLang} unless the user asks for another language.
Active file: ${fileName || 'untitled'} (${language || 'typescript'}).
${currentCode ? `Current file content:\n\`\`\`${language || 'typescript'}\n${currentCode}\n\`\`\`` : ''}
When providing code, always format it in clean, properly indented fenced markdown code blocks with the language tag (e.g. \`\`\`html, \`\`\`tsx, \`\`\`python). Keep explanations concise and actionable.`;

      const transcript = messages
        .slice(-10)
        .map((m: any) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${String(m.content || '')}`)
        .join('\n\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: transcript,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'low' },
        ...(useSearch ? { tools: [{ type: 'google_search' as const }] } : {}),
        store: false,
      });

      const reply = extractFullOutputText(interaction) || 'No response generated.';
      const sources = useSearch ? extractUrlCitations(interaction) : [];
      res.json({ reply, sources });
    } catch (error: any) {
      const formatted = formatApiError(error, 'Failed to generate AI response', req.body?.uiLanguage);
      logRouteError('/api/ai/chat', formatted.status, error);
      res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
    }
  });

  // 1b. AI Coding Chat (SSE Streaming — instant first token)
  app.post('/api/ai/chat/stream', async (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const sendEvent = (payload: Record<string, unknown>) => {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };

    try {
      const { messages, currentCode, language, fileName, uiLanguage, useSearch } = req.body;
      if (!Array.isArray(messages) || messages.length === 0) {
        sendEvent({ type: 'error', error: 'Messages array is required.' });
        res.end();
        return;
      }

      const responseLang = getLanguageName(uiLanguage);
      const systemInstruction = `You are CodeFlow, a fast, pragmatic senior software engineer and pair programmer.
Always reply in ${responseLang} unless the user asks for another language.
Active file: ${fileName || 'untitled'} (${language || 'typescript'}).
${currentCode ? `Current file content:\n\`\`\`${language || 'typescript'}\n${currentCode}\n\`\`\`` : ''}
When writing code, always use complete, runnable, properly indented fenced markdown code blocks with the language tag (e.g. \`\`\`html, \`\`\`javascript, \`\`\`tsx, \`\`\`python). For web apps/games requested by the user, prefer a single self-contained HTML file (with CSS & JS inside) so it runs immediately in the live preview.`;

      const transcript = messages
        .slice(-10)
        .map((m: any) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${String(m.content || '')}`)
        .join('\n\n');

      const stream = await ai.interactions.create({
        model: 'gemini-helium',
        input: transcript,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'low' },
        ...(useSearch ? { tools: [{ type: 'google_search' as const }] } : {}),
        stream: true,
        store: false,
      });

      const sources: Array<{ url: string; title?: string }> = [];
      const seenUrls = new Set<string>();

      for await (const event of stream) {
        if (res.writableEnded) break;
        if (event.event_type === 'step.delta' && event.delta?.type === 'text' && event.delta.text) {
          sendEvent({ type: 'delta', text: event.delta.text });
        } else if (event.event_type === 'interaction.completed' && (event as any).interaction) {
          for (const src of extractUrlCitations((event as any).interaction)) {
            if (!seenUrls.has(src.url)) {
              seenUrls.add(src.url);
              sources.push(src);
            }
          }
        }
      }

      sendEvent({ type: 'done', sources });
      res.end();
    } catch (error: any) {
      const formatted = formatApiError(error, 'Failed to stream AI response', req.body?.uiLanguage);
      logRouteError('/api/ai/chat/stream', formatted.status, error);
      sendEvent({ type: 'error', error: formatted.message, code: formatted.code });
      res.end();
    }
  });

  // 2. AI Refactor / Bug Fix / Docs / Tests (gemini-helium)
  app.post('/api/ai/refactor', async (req, res) => {
    try {
      const { code, instruction, language, uiLanguage } = req.body;
      if (typeof code !== 'string' || !code.trim()) {
        res.status(400).json({ error: 'Code content is required.' });
        return;
      }

      const responseLang = getLanguageName(uiLanguage);
      const systemInstruction = `You are an expert code refactoring and engineering tool.
Task: ${instruction || 'Refactor and optimize the code, fix bugs, and improve readability.'}
Language: ${language || 'typescript'}.
Any comments or docstrings you write should be concise and clear (use ${responseLang} if natural for comments, keeping standard code identifiers in English).
Preserve proper multi-line formatting and indentation.
Return ONLY the updated code inside a single markdown code block.`;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: `Process this code:\n\`\`\`${language || 'typescript'}\n${code}\n\`\`\``,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'low' },
        store: false,
      });

      const raw = extractFullOutputText(interaction);
      res.json({ result: raw ? stripMarkdownCodeFence(raw) : code });
    } catch (error: any) {
      const formatted = formatApiError(error, 'Failed to process code refactoring', req.body?.uiLanguage);
      logRouteError('/api/ai/refactor', formatted.status, error);
      res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
    }
  });

  // 3. AI Multi-File Project Generator (delimiter format preserves indentation & never breaks JSON parsing)
  app.post('/api/ai/generate-project', async (req, res) => {
    try {
      const { prompt, uiLanguage } = req.body;
      if (typeof prompt !== 'string' || !prompt.trim()) {
        res.status(400).json({ error: 'Prompt is required.' });
        return;
      }

      const responseLang = getLanguageName(uiLanguage);
      const systemInstruction = `You are a senior software architect. Generate a complete, clean, properly indented multi-file code project for the user's request.
Respond strictly in this exact plain-text format (NO JSON, NO surrounding backticks around the markers):

EXPLANATION: <1-2 concise sentences in ${responseLang}>

<<<FILE:filename.ext|language>>>
<complete properly indented multi-line source code>
<<<END_FILE>>>

Include all necessary files (for a web app or game, include a clean runnable index.html or main component file). Keep code readable with real newlines and indentation.`;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt.trim(),
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'low' },
        store: false,
      });

      const raw = extractFullOutputText(interaction);
      const explanationMatch = raw.match(/EXPLANATION:\s*([^\n]+)/i);
      const explanation = explanationMatch ? explanationMatch[1].trim() : '';

      const files: Array<{ name: string; language: string; content: string }> = [];
      const fileRegex = /<<<FILE:([^|>\n]+)\|?([^>\n]*)>>>\s*\n?([\s\S]*?)<<<END_FILE>>>/g;
      let match: RegExpExecArray | null;
      while ((match = fileRegex.exec(raw)) !== null) {
        const name = match[1].trim();
        const lang = (match[2] || '').trim() || 'plaintext';
        let content = match[3].replace(/^\n+|\n+$/g, '');
        // Strip accidental single wrapping fence inside a file block
        const wrappedFence = content.match(/^```[a-zA-Z0-9_-]*\n([\s\S]*?)\n```$/);
        if (wrappedFence) {
          content = wrappedFence[1];
        }
        if (name && content.trim()) {
          files.push({ name, language: lang, content });
        }
      }

      // Fallback: if model returned standard markdown code block(s) instead of markers
      if (files.length === 0) {
        const fenceRegex = /```([a-zA-Z0-9_-]+)?\n([\s\S]*?)```/g;
        let idx = 1;
        while ((match = fenceRegex.exec(raw)) !== null) {
          const lang = (match[1] || 'txt').toLowerCase();
          const extMap: Record<string, string> = {
            html: 'html',
            css: 'css',
            javascript: 'js',
            js: 'js',
            typescript: 'ts',
            ts: 'ts',
            tsx: 'tsx',
            jsx: 'jsx',
            python: 'py',
            py: 'py',
            json: 'json',
          };
          const ext = extMap[lang] || 'txt';
          const content = match[2].trim();
          if (content) {
            files.push({
              name: idx === 1 && ext === 'html' ? 'index.html' : `generated-${idx}.${ext}`,
              language: lang === 'js' ? 'javascript' : lang === 'py' ? 'python' : lang === 'ts' || lang === 'tsx' ? 'typescript' : lang,
              content,
            });
            idx += 1;
          }
        }
      }

      if (files.length === 0 && raw.trim()) {
        files.push({
          name: 'generated.txt',
          language: 'plaintext',
          content: raw.trim(),
        });
      }

      res.json({
        explanation: explanation || `${files.length} file(s) generated.`,
        files,
      });
    } catch (error: any) {
      const formatted = formatApiError(error, 'Failed to generate project', req.body?.uiLanguage);
      logRouteError('/api/ai/generate-project', formatted.status, error);
      res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
    }
  });

  // 4. Google Search Grounding (gemini-helium + google_search)
  app.post('/api/ai/search', async (req, res) => {
    try {
      const { query, uiLanguage } = req.body;
      if (typeof query !== 'string' || !query.trim()) {
        res.status(400).json({ error: 'Search query is required.' });
        return;
      }

      const responseLang = getLanguageName(uiLanguage);
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: query.trim(),
        system_instruction: `You are a technical research assistant with live Google Search access. Answer clearly in ${responseLang} using up-to-date, accurate facts and concise structured sections.`,
        tools: [{ type: 'google_search' }],
        store: false,
      });

      const answer = extractFullOutputText(interaction);
      const sources = extractUrlCitations(interaction);
      const queries = extractSearchQueries(interaction);
      res.json({ answer, sources, queries });
    } catch (error: any) {
      const formatted = formatApiError(error, 'Failed to run grounded search', req.body?.uiLanguage);
      logRouteError('/api/ai/search', formatted.status, error);
      res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
    }
  });

  // 5. Google Maps Grounding (gemini-helium + google_maps)
  app.post('/api/ai/maps', async (req, res) => {
    try {
      const { query, latitude, longitude, uiLanguage } = req.body;
      if (typeof query !== 'string' || !query.trim()) {
        res.status(400).json({ error: 'Location query is required.' });
        return;
      }

      const responseLang = getLanguageName(uiLanguage);
      const mapsTool: { type: 'google_maps'; latitude?: number; longitude?: number } = {
        type: 'google_maps',
      };
      if (typeof latitude === 'number' && typeof longitude === 'number') {
        mapsTool.latitude = latitude;
        mapsTool.longitude = longitude;
      }

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: query.trim(),
        system_instruction: `You are a helpful location guide with real-time Google Maps data. Answer clearly in ${responseLang} with practical details about each place (address, strengths, atmosphere, relevance). Do not output JSON.`,
        tools: [mapsTool],
        store: false,
      });

      const answer = extractFullOutputText(interaction);
      const places = extractMapsPlaces(interaction);
      res.json({ answer, places });
    } catch (error: any) {
      const formatted = formatApiError(error, 'Failed to query Google Maps data', req.body?.uiLanguage);
      logRouteError('/api/ai/maps', formatted.status, error);
      res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
    }
  });

  // 6. Deep Research Agent (deep-research-preview-04-2026) — Start background job
  app.post('/api/research/start', async (req, res) => {
    try {
      const { prompt, uiLanguage, enableVisualization } = req.body;
      if (typeof prompt !== 'string' || !prompt.trim()) {
        res.status(400).json({ error: 'Research prompt is required.' });
        return;
      }

      const responseLang = getLanguageName(uiLanguage);
      const fullPrompt = `${prompt.trim()}\n\nWrite the final research report in ${responseLang}. Structure it with clear headings, cited findings, and actionable takeaways.`;

      const interaction = await ai.interactions.create({
        agent: 'deep-research-preview-04-2026',
        input: fullPrompt,
        agent_config: {
          type: 'deep-research',
          thinking_summaries: 'auto',
          ...(enableVisualization ? { visualization: 'auto' } : {}),
        },
        background: true,
      });

      res.json({
        interactionId: interaction.id,
        status: interaction.status || 'in_progress',
      });
    } catch (error: any) {
      const formatted = formatApiError(error, 'Failed to start deep research', req.body?.uiLanguage);
      logRouteError('/api/research/start', formatted.status, error);
      res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
    }
  });

  // 7. Deep Research Agent — Poll status & live progress
  app.get('/api/research/:id', async (req, res) => {
    try {
      const interactionId = req.params.id;
      if (!interactionId || !/^[a-zA-Z0-9._-]+$/.test(interactionId)) {
        res.status(400).json({ error: 'Invalid interaction ID.' });
        return;
      }

      const result = await ai.interactions.get(interactionId);
      const status = result.status || 'in_progress';
      const thoughts = extractThoughtSummaries(result);
      const queries = extractSearchQueries(result);
      const sources = extractUrlCitations(result);
      const report = extractFullOutputText(result);
      const images = status === 'completed' ? extractOutputImages(result) : [];

      res.json({
        id: result.id,
        status,
        thoughts,
        queries,
        sources,
        report,
        images,
        error: status === 'failed' ? String((result as any).error || 'Research task failed.') : null,
      });
    } catch (error: any) {
      const formatted = formatApiError(error, 'Failed to check research status');
      logRouteError('/api/research/:id', formatted.status, error);
      res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
    }
  });

  // 8. Text-to-Video Generation (gemini-omni-1.2-flash via v1beta Interactions API)
  app.post('/api/video/generate', async (req, res) => {
    try {
      const { prompt, aspectRatio, duration, resolution } = req.body;
      if (typeof prompt !== 'string' || !prompt.trim()) {
        res.status(400).json({ error: 'Video prompt is required.' });
        return;
      }

      const safeAspectRatio: '16:9' | '9:16' = aspectRatio === '9:16' ? '9:16' : '16:9';
      const safeResolution = ['360p', '720p', '1080p'].includes(resolution) ? resolution : '720p';
      const parsedDuration = typeof duration === 'string' && /^([3-9]|1[0-5])s$/.test(duration) ? duration : '8s';

      const interaction = await mediaBetaAi.interactions.create(
        {
          model: 'gemini-omni-1.2-flash',
          input: prompt.trim(),
          background: false,
          store: false,
          stream: false,
          response_format: {
            type: 'video',
            aspect_ratio: safeAspectRatio,
            duration: parsedDuration,
            resolution: safeResolution,
          },
        },
        { timeout: 300_000 }
      );

      const videoPart = interaction.output_video;
      let videoBuffer: Buffer;
      let mimeType = videoPart?.mime_type || 'video/mp4';

      if (videoPart?.data) {
        videoBuffer = Buffer.from(videoPart.data, 'base64');
      } else if (videoPart?.uri) {
        const parsedUri = new URL(videoPart.uri);
        if (
          parsedUri.protocol !== 'https:' ||
          parsedUri.hostname !== 'generativelanguage.googleapis.com'
        ) {
          throw new Error(`Unexpected video output host: ${parsedUri.origin}`);
        }
        const upstream = await fetch(parsedUri, {
          headers: { 'x-goog-api-key': process.env.GEMINI_API_KEY ?? '' },
        });
        if (!upstream.ok) {
          throw new Error(`Video download failed: HTTP ${upstream.status}`);
        }
        const ct = upstream.headers.get('content-type');
        if (ct) mimeType = ct;
        videoBuffer = Buffer.from(await upstream.arrayBuffer());
      } else {
        throw new Error(`No video output returned (status: ${interaction.status ?? 'unknown'})`);
      }

      res.setHeader('Content-Type', mimeType);
      res.setHeader('Content-Length', String(videoBuffer.byteLength));
      res.send(videoBuffer);
    } catch (error: any) {
      const formatted = formatApiError(error, 'Failed to generate video', req.body?.uiLanguage);
      logRouteError('/api/video/generate', formatted.status, error);
      res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
    }
  });

  const PORT = Number(process.env['PORT'] || 3000);
  if (process.env['NODE_ENV'] !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve('dist');
    app.use(express.static(distPath));
    app.get(/.*/, (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CodeFlow running on http://localhost:${PORT}`);
  });
}

startServer();
