import type { ProgressState } from '../types/exam'
import { mergeProgress } from './progressMerge'
import { importProgressJson } from './progressStore'

const SYNC_CONFIG_KEY = 'advokat-exam-gist-sync-v1'
export const GIST_FILENAME = 'advokat-exam-progress.json'
const GIST_DESCRIPTION = 'Advokat Exam Trainer Progress (private sync)'

export interface GistSyncConfig {
  token: string
  gistId: string | null
  lastSyncedAt: string | null
}

export function loadGistConfig(storage: Storage = localStorage): GistSyncConfig | null {
  try {
    const raw = storage.getItem(SYNC_CONFIG_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<GistSyncConfig>
    if (!parsed.token || typeof parsed.token !== 'string') return null
    return {
      token: parsed.token.trim(),
      gistId: typeof parsed.gistId === 'string' ? parsed.gistId : null,
      lastSyncedAt: typeof parsed.lastSyncedAt === 'string' ? parsed.lastSyncedAt : null,
    }
  } catch {
    return null
  }
}

export function saveGistConfig(config: GistSyncConfig | null, storage: Storage = localStorage): void {
  try {
    if (!config) {
      storage.removeItem(SYNC_CONFIG_KEY)
    } else {
      storage.setItem(SYNC_CONFIG_KEY, JSON.stringify(config))
    }
  } catch {
    // ignore storage errors
  }
}

function authHeaders(token: string): Record<string, string> {
  return {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  }
}

interface GitHubGistFile {
  content?: string
  truncated?: boolean
  raw_url?: string
}

interface GitHubGistResponse {
  id: string
  files: Record<string, GitHubGistFile>
}

async function findExistingGistId(token: string): Promise<string | null> {
  const res = await fetch('https://api.github.com/gists?per_page=100', {
    headers: authHeaders(token),
  })
  if (res.status === 401 || res.status === 403) {
    throw new Error('Токен GitHub недействителен или у него нет права «gist».')
  }
  if (!res.ok) {
    throw new Error(`Ошибка GitHub API (${res.status}) при поиске Gist.`)
  }
  const list = (await res.json()) as GitHubGistResponse[]
  const found = list.find((g) => g.files && Object.prototype.hasOwnProperty.call(g.files, GIST_FILENAME))
  return found ? found.id : null
}

async function createPrivateGist(token: string, progress: ProgressState): Promise<string> {
  const res = await fetch('https://api.github.com/gists', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({
      description: GIST_DESCRIPTION,
      public: false,
      files: {
        [GIST_FILENAME]: {
          content: JSON.stringify(progress, null, 2),
        },
      },
    }),
  })
  if (res.status === 401 || res.status === 403) {
    throw new Error('Токен GitHub недействителен или у него нет права «gist».')
  }
  if (!res.ok) {
    throw new Error(`Не удалось создать приватный Gist (код ${res.status}).`)
  }
  const created = (await res.json()) as GitHubGistResponse
  return created.id
}

async function readRemoteProgress(token: string, gistId: string): Promise<ProgressState | null> {
  const res = await fetch(`https://api.github.com/gists/${gistId}`, {
    headers: authHeaders(token),
  })
  if (res.status === 404) return null
  if (res.status === 401 || res.status === 403) {
    throw new Error('Токен GitHub недействителен или у него нет права «gist».')
  }
  if (!res.ok) {
    throw new Error(`Ошибка чтения Gist (код ${res.status}).`)
  }
  const gist = (await res.json()) as GitHubGistResponse
  const file = gist.files?.[GIST_FILENAME]
  if (!file) return null

  let content = file.content ?? ''
  if (file.truncated && file.raw_url) {
    const rawRes = await fetch(file.raw_url)
    if (rawRes.ok) content = await rawRes.text()
  }
  const parsed = importProgressJson(content)
  return parsed.ok ? parsed.state : null
}

async function updateGist(token: string, gistId: string, progress: ProgressState): Promise<void> {
  const res = await fetch(`https://api.github.com/gists/${gistId}`, {
    method: 'PATCH',
    headers: authHeaders(token),
    body: JSON.stringify({
      files: {
        [GIST_FILENAME]: {
          content: JSON.stringify(progress, null, 2),
        },
      },
    }),
  })
  if (res.status === 401 || res.status === 403) {
    throw new Error('Токен GitHub недействителен или у него нет права «gist».')
  }
  if (!res.ok) {
    throw new Error(`Ошибка сохранения в Gist (код ${res.status}).`)
  }
}

export type SyncResult =
  | { ok: true; merged: ProgressState; gistId: string; syncedAt: string }
  | { ok: false; error: string }

export async function syncWithGist(
  localProgress: ProgressState,
  config: GistSyncConfig,
): Promise<SyncResult> {
  try {
    const token = config.token.trim()
    if (!token) {
      return { ok: false, error: 'Не указан токен GitHub.' }
    }

    let gistId = config.gistId
    if (!gistId) {
      gistId = await findExistingGistId(token)
    }

    if (!gistId) {
      const createdId = await createPrivateGist(token, localProgress)
      return {
        ok: true,
        merged: localProgress,
        gistId: createdId,
        syncedAt: new Date().toISOString(),
      }
    }

    const remote = await readRemoteProgress(token, gistId)
    if (!remote) {
      // Gist was deleted or missing file — re-search or recreate
      const refound = await findExistingGistId(token)
      const targetId = refound ?? (await createPrivateGist(token, localProgress))
      if (refound) {
        const refoundRemote = await readRemoteProgress(token, refound)
        const merged = refoundRemote ? mergeProgress(localProgress, refoundRemote) : localProgress
        await updateGist(token, targetId, merged)
        return {
          ok: true,
          merged,
          gistId: targetId,
          syncedAt: new Date().toISOString(),
        }
      }
      return {
        ok: true,
        merged: localProgress,
        gistId: targetId,
        syncedAt: new Date().toISOString(),
      }
    }

    const merged = mergeProgress(localProgress, remote)
    await updateGist(token, gistId, merged)
    return {
      ok: true,
      merged,
      gistId,
      syncedAt: new Date().toISOString(),
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Нет соединения с GitHub.'
    return { ok: false, error: message }
  }
}
