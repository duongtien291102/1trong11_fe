import { z } from 'zod'
import { monthlyCatalogSchema } from '../model/monthlyCatalog.ts'

const factSchema = z.object({
  id: z.string(),
  countryId: z.enum(['US', 'VN', 'SV', 'NO']),
  category: z.enum(['POPULATION', 'PRISON_LIFE', 'REINTEGRATION', 'LEGAL']),
  text: z.string(),
  referenceDate: z.string(),
  status: z.string(),
  sourceIds: z.array(z.string()),
  displaySlot: z.string(),
  collectionStatus: z.literal('DONE'),
})

const endingSchema = z.object({
  id: z.enum(['REHABILITATED', 'EXONERATED', 'KINGPIN', 'ESCAPED', 'RECIDIVIST', 'DECEASED']),
  title: z.string(),
  variants: z.array(z.string()),
  summary: z.string(),
})

const eventSchema = z.object({
  id: z.string(),
  tags: z.array(z.string()),
}).passthrough()

const catalogSchema = z.object({
  version: z.literal('2.4'),
  countries: z.array(z.record(z.string(), z.unknown())).length(4),
  crimes: z.array(z.record(z.string(), z.unknown())).length(30),
  events: z.array(eventSchema).min(270),
  ...monthlyCatalogSchema.shape,
  sources: z.array(z.record(z.string(), z.unknown())).length(18),
  facts: z.array(factSchema).length(48),
  endings: z.array(endingSchema).length(6),
  policy: z.record(z.string(), z.unknown()),
})

export type RemoteCatalog = z.infer<typeof catalogSchema>

const clientIdKey = 'prison_sim_client_id'
const clientTokenKey = 'prison_sim_client_token'

function apiBase(): string {
  const env = (import.meta as { env?: Record<string, string | undefined> }).env
  return (env?.VITE_API_URL ?? '').replace(/\/$/, '')
}

export function getClientSaveId(): string {
  try {
    const existing = window.localStorage.getItem(clientIdKey)
    if (existing && /^[a-zA-Z0-9_-]{4,64}$/.test(existing)) return existing
    const generated = `u-${crypto.randomUUID()}`
    window.localStorage.setItem(clientIdKey, generated)
    return generated
  } catch {
    return 'u-memory-session'
  }
}

export function getClientSaveToken(): string {
  try {
    const existing = window.localStorage.getItem(clientTokenKey)
    if (existing && /^[a-zA-Z0-9_-]{16,128}$/.test(existing)) return existing
    const generated = `${crypto.randomUUID()}-${crypto.randomUUID()}`
    window.localStorage.setItem(clientTokenKey, generated)
    return generated
  } catch {
    return 't-memory-session-fallback-token'
  }
}

export async function fetchCatalog(signal?: AbortSignal): Promise<RemoteCatalog> {
  const response = await fetch(`${apiBase()}/api/catalog`, { signal })
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`)
  }
  const raw: unknown = await response.json()
  return catalogSchema.parse(raw)
}

export async function fetchRemoteSave(id: string, signal?: AbortSignal): Promise<unknown | null> {
  const response = await fetch(`${apiBase()}/api/saves/${encodeURIComponent(id)}`, {
    signal,
    headers: { 'X-Save-Token': getClientSaveToken() },
  })
  if (response.status === 404) return null
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return response.json()
}

export function compactRemoteSave(payload: unknown): string {
  const encoder = new TextEncoder()
  const raw = JSON.stringify(payload)
  if (encoder.encode(raw).length <= 58_000 || !payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return raw
  }
  const clone: Record<string, unknown> = { ...(payload as Record<string, unknown>), microEventLog: [] }
  const noMicro = JSON.stringify(clone)
  if (encoder.encode(noMicro).length <= 58_000 || !Array.isArray(clone.eventLog)) {
    return noMicro
  }
  const entries = clone.eventLog as Array<{ kind?: string }>
  const notes = entries.filter(e => e?.kind === 'note')
  const others = entries.filter(e => e?.kind !== 'note')
  for (const keep of [80, 40, 20]) {
    const compacted = JSON.stringify({ ...clone, eventLog: [...notes, ...others.slice(-keep)] })
    if (encoder.encode(compacted).length <= 58_000) return compacted
  }
  const minimal: Record<string, unknown> = { ...clone, eventLog: notes.slice(-40) }
  const minimalJson = JSON.stringify(minimal)
  if (encoder.encode(minimalJson).length <= 58_000 || !('world2d' in minimal)) return minimalJson
  delete minimal.world2d
  return JSON.stringify(minimal)
}

export async function pushRemoteSave(id: string, payload: unknown): Promise<boolean> {
  try {
    const response = await fetch(`${apiBase()}/api/saves/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'X-Save-Token': getClientSaveToken(),
      },
      body: compactRemoteSave(payload),
    })
    return response.ok
  } catch {
    return false
  }
}
