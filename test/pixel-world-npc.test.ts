import assert from 'node:assert/strict'
import test from 'node:test'
import events from '../src/entities/game-session/data/events.json' with { type: 'json' }
import type { GameEvent } from '../src/entities/game-session/model/types.ts'
import {
  NPC_OVERRIDES,
  getNpcDialogue,
  resolveEventNpc,
  type NpcId,
} from '../src/features/pixel-world/model/npcMapping.ts'

function isVnEligible(e: GameEvent): boolean {
  const all = e.conditions.allOf ?? []
  const any = e.conditions.anyOf ?? []
  for (const c of all) {
    if (Array.isArray(c.countries) && !c.countries.includes('VN')) return false
    if (Array.isArray(c.excludedCountries) && c.excludedCountries.includes('VN')) return false
  }
  if (any.length > 0) {
    const countryClauses = any.filter(c => Array.isArray(c.countries) || Array.isArray(c.excludedCountries))
    if (countryClauses.length === any.length) {
      const ok = any.some(c =>
        (!Array.isArray(c.countries) || c.countries.includes('VN')) &&
        (!Array.isArray(c.excludedCountries) || !c.excludedCountries.includes('VN')),
      )
      if (!ok) return false
    }
  }
  return true
}

const VALID_NPCS = new Set<NpcId>([
  'cellmate', 'cellBoss', 'guard', 'foreman', 'instructor', 'canteen_staff', 'medic', 'visitor',
])

test('all VN-eligible prison events map to valid NPCs, honor NPC_OVERRIDES, and none exceed 40%', () => {
  const vnPrison = (events as unknown as GameEvent[]).filter(e => e.phase !== 'POST_RELEASE' && isVnEligible(e))
  assert.ok(vnPrison.length >= 100, `Expected ~119 VN prison events, got ${vnPrison.length}`)

  const counts = new Map<NpcId, number>()
  for (const ev of vnPrison) {
    const npc = resolveEventNpc(ev)
    assert.ok(VALID_NPCS.has(npc), `Invalid NPC ${npc} for ${ev.id}`)
    counts.set(npc, (counts.get(npc) ?? 0) + 1)
  }

  for (const [eventId, expectedNpc] of Object.entries(NPC_OVERRIDES)) {
    const ev = (events as unknown as GameEvent[]).find(e => e.id === eventId)
    assert.ok(ev, `Missing override event ${eventId}`)
    assert.equal(resolveEventNpc(ev), expectedNpc, `Override mismatch for ${eventId}`)
  }

  for (const [npc, count] of counts.entries()) {
    const ratio = count / vnPrison.length
    assert.ok(ratio <= 0.4, `NPC ${npc} exceeds 40% share: ${(ratio * 100).toFixed(1)}%`)
  }
})

test('fixed dialogue changes across all 3 relationship tiers (>=2, -1..1, <=-2)', () => {
  for (const role of ['cellmate', 'cellBoss', 'guard'] as const) {
    const pos = getNpcDialogue(role, { cellBoss: 5, cellmate: 5, guard: 5 })
    const mid = getNpcDialogue(role, { cellBoss: 0, cellmate: 0, guard: 0 })
    const neg = getNpcDialogue(role, { cellBoss: -5, cellmate: -5, guard: -5 })
    assert.notEqual(pos, mid)
    assert.notEqual(mid, neg)
    assert.notEqual(pos, neg)
  }
})
