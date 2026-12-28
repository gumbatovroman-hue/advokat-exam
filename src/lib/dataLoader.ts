import type { FpaQuestion, MiniQuizQuestion, OralIndexItem, OralQuestion } from '../types/exam'

let fpaCache: FpaQuestion[] | null = null
let indexCache: OralIndexItem[] | null = null
const chunkCache = new Map<string, OralQuestion[]>()

export async function loadFpaQuestions(): Promise<FpaQuestion[]> {
  if (fpaCache) return fpaCache
  const mod = await import('../data/fpa-questions.json')
  fpaCache = mod.default as FpaQuestion[]
  return fpaCache
}

export async function loadTicketIndex(): Promise<OralIndexItem[]> {
  if (indexCache) return indexCache
  const mod = await import('../data/tickets/index.json')
  indexCache = mod.default as OralIndexItem[]
  return indexCache
}

export async function loadTicketChunk(chunk: string): Promise<OralQuestion[]> {
  const existing = chunkCache.get(chunk)
  if (existing) return existing

  let mod: { default: unknown }
  switch (chunk) {
    case 'tickets-01-07':
      mod = await import('../data/tickets/tickets-01-07.json')
      break
    case 'tickets-08-14':
      mod = await import('../data/tickets/tickets-08-14.json')
      break
    case 'tickets-15-21':
      mod = await import('../data/tickets/tickets-15-21.json')
      break
    case 'tickets-22-28':
      mod = await import('../data/tickets/tickets-22-28.json')
      break
    case 'tickets-29-35':
      mod = await import('../data/tickets/tickets-29-35.json')
      break
    case 'tickets-36-42':
      mod = await import('../data/tickets/tickets-36-42.json')
      break
    default:
      throw new Error(`Unknown ticket chunk: ${chunk}`)
  }

  const data = mod.default as OralQuestion[]
  chunkCache.set(chunk, data)
  return data
}

export async function loadOralQuestion(id: string): Promise<OralQuestion | undefined> {
  const index = await loadTicketIndex()
  const entry = index.find((item) => item.id === id)
  if (!entry) return undefined
  const chunk = await loadTicketChunk(entry.chunk)
  return chunk.find((q) => q.id === id)
}

export async function loadAllMiniQuizzes(): Promise<MiniQuizQuestion[]> {
  const chunks = [
    'tickets-01-07',
    'tickets-08-14',
    'tickets-15-21',
    'tickets-22-28',
    'tickets-29-35',
    'tickets-36-42',
  ]
  const loaded = await Promise.all(chunks.map((c) => loadTicketChunk(c)))
  return loaded.flatMap((list) => list.flatMap((oral) => oral.miniQuiz))
}
