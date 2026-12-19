import rawTagDefinitions from '../data/consequence-tags.json' with { type: 'json' }
import { clamp } from './rules.ts'
import type {
  Actor,
  ChoiceTagDelta,
  ConsequenceTagDefinition,
  ConsequenceTagId,
  PlayerTagState,
} from './types.ts'

export const consequenceTagDefinitions = rawTagDefinitions as ConsequenceTagDefinition[]

export function findTagDefinition(
  id: ConsequenceTagId,
  definitions: readonly ConsequenceTagDefinition[] = consequenceTagDefinitions,
): ConsequenceTagDefinition | undefined {
  return definitions.find(d => d.id === id)
}

export function isTagActive(tag: PlayerTagState, currentMonth: number): boolean {
  return tag.expiresAt === null || tag.expiresAt > currentMonth
}

export function getActiveTags(actor: Actor, currentMonth: number): PlayerTagState[] {
  return (actor.tags ?? []).filter(t => isTagActive(t, currentMonth))
}

export function hasActiveTag(actor: Actor, tagId: string, currentMonth: number): boolean {
  return getActiveTags(actor, currentMonth).some(t => t.id === tagId)
}

/**
 * Step 2: Mark expired tags as inactive (keep PlayerTagState & eventLog intact).
 */
export function processExpiredTags(actor: Actor, currentMonth: number): void {
  if (!actor.tags?.length) return
  for (const tag of actor.tags) {
    if (tag.expiresAt !== null && tag.expiresAt <= currentMonth) {
      // Already expired; retained in actor.tags as historical record and excluded by isTagActive()
      tag.expiresAt = Math.min(tag.expiresAt, currentMonth)
    }
  }
}

/**
 * Step 8: Add/refresh/remove tags after applying choice effects.
 * - Existing active tag: refreshes expiresAt, preserves intensity (<= 3).
 * - Removed tag: sets expiresAt = currentMonth (keeps state & eventLog).
 */
export function applyChoiceTags(
  actor: Actor,
  tagDelta: ChoiceTagDelta | undefined,
  sourceEvent: string,
  sourceChoice: string,
  currentMonth: number,
  definitions: readonly ConsequenceTagDefinition[] = consequenceTagDefinitions,
): void {
  if (!tagDelta) return
  if (!actor.tags) actor.tags = []

  if (tagDelta.remove?.length) {
    for (const id of tagDelta.remove) {
      for (const existing of actor.tags) {
        if (existing.id === id && isTagActive(existing, currentMonth)) {
          existing.expiresAt = currentMonth
        }
      }
    }
  }

  if (tagDelta.add?.length) {
    for (const id of tagDelta.add) {
      const def = findTagDefinition(id, definitions)
      if (!def) continue
      const nextExpiry = def.defaultDurationMonths === null ? null : currentMonth + def.defaultDurationMonths
      const active = actor.tags.find(t => t.id === id && isTagActive(t, currentMonth))
      if (active) {
        active.expiresAt = nextExpiry
        active.intensity = clamp(active.intensity, 1, 3) as 1 | 2 | 3
      } else {
        const rawIntensity = tagDelta.intensity ?? def.defaultIntensity
        actor.tags.push({
          id,
          sourceEvent,
          sourceChoice,
          createdAt: currentMonth,
          expiresAt: nextExpiry,
          intensity: clamp(rawIntensity, 1, 3) as 1 | 2 | 3,
        })
      }
    }
  }
}

/**
 * Evaluate tag effects on an event: lock > accelerate > unlock.
 */
export function evaluateEventTags(
  actor: Actor,
  eventId: string,
  currentMonth: number,
  definitions: readonly ConsequenceTagDefinition[] = consequenceTagDefinitions,
): { locked: boolean; unlocked: boolean; weightMultiplier: number } {
  const active = getActiveTags(actor, currentMonth)
  let locked = false
  let unlocked = false
  let accelerateCount = 0

  for (const tag of active) {
    const def = findTagDefinition(tag.id, definitions)
    if (!def) continue
    if (def.affects.events.lock.includes(eventId)) locked = true
    if (def.affects.events.accelerate.includes(eventId)) accelerateCount++
    if (def.affects.events.unlock.includes(eventId)) unlocked = true
  }

  // Priority: lock > accelerate > unlock
  if (locked) {
    return { locked: true, unlocked: false, weightMultiplier: 0 }
  }
  const weightMultiplier = 1 + 0.5 * accelerateCount
  return { locked: false, unlocked, weightMultiplier }
}
