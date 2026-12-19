import { country, crime, events } from './catalog.ts'
import { random, weighted } from './random.ts'
import { ARCHETYPE_TIE_BREAK_ORDER, assess, changeStats, clamp, getDominantArchetype, increaseSentence, phaseOf, reduceSentence, strike } from './rules.ts'
import { formatCastText } from './spawn.ts'
import { applyChoiceTags, consequenceTagDefinitions, evaluateEventTags, hasActiveTag } from './tag-engine.ts'
import type { Actor, Choice, Clause, ConsequenceTagDefinition, CountryId, GameEvent, Stance } from './types.ts'

export function choiceUnlocked(choice: Choice, actor: Pick<Actor, 'archetypeScores'>): boolean {
  if (!choice.requireArchetype) return true
  const score = actor.archetypeScores?.[choice.requireArchetype.archetype] ?? 0
  return score >= choice.requireArchetype.minScore
}

export function choiceActualCost(choice: Choice, countryId: CountryId): number {
  const funds = choice.effects.stats?.funds
  if (funds === undefined || funds >= 0) return 0
  const multiplier = choice.dynamicCost ? country(countryId).gameplayTuning.legalCostMultiplier : 1
  return Math.round(Math.abs(funds) * multiplier)
}

function matches(a: Actor, stance: Stance | undefined, clause: Clause, month = 0) {
  const values: Record<string,number> = { ServedMonths:a.served, Health:a.stats.health, Sanity:a.stats.sanity, Rehab:a.stats.rehab,
    Respect:a.stats.respect, Funds:a.stats.funds, FamilySupport:a.flags.familySupport, GangTier:a.flags.gangTier, Strikes:a.flags.strikes,
    SentenceRemaining:a.sentenceRemaining, PostReleaseMonths:a.postMonth }
  const crimeCategory = crime(a.crimeId)?.category
  return Object.entries(clause).every(([key,value]) => {
    if (key === 'countries' || key === 'excludedCountries') return Array.isArray(value) && value.includes(a.countryId) === (key === 'countries')
    if (key === 'crimes' || key === 'excludedCrimes') return Array.isArray(value) && value.includes(a.crimeId) === (key === 'crimes')
    if (key === 'crimeCategories' || key === 'excludedCrimeCategories') {
      return Boolean(crimeCategory) && Array.isArray(value) && value.includes(crimeCategory!) === (key === 'crimeCategories')
    }
    if (key === 'stance') return stance === value
    if (key === 'postReleaseMonth') return a.postMonth === value
    if (key === 'gangTier' || key === 'isWrongful' || key === 'isSnitch') return a.flags[key] === value
    if (key === 'hasTag') return typeof value === 'string' && hasActiveTag(a, value, month)
    if (key === 'notHasTag') return typeof value === 'string' && !hasActiveTag(a, value, month)
    const n = values[key.slice(3)]
    return n !== undefined && typeof value === 'number' && (key.startsWith('min') ? n >= value : key.startsWith('max') && n <= value)
  })
}
export function eligible(
  e: GameEvent,
  a: Actor,
  stance: Stance,
  month: number,
  tagDefinitions: readonly ConsequenceTagDefinition[] = consequenceTagDefinitions,
) {
  const phase = phaseOf(a)
  if (e.phase !== phase && !(e.phase === 'ANY' && phase !== 'POST_RELEASE')) return false
  const last = a.recentEventCooldowns[e.id]
  if (last !== undefined && (e.oneTime || month - last < (e.cooldownMonths ?? 1))) return false
  if (evaluateEventTags(a, e.id, month, tagDefinitions).locked) return false
  return matchesConditions(e.conditions,a,stance,month)
}
export function matchesConditions(conditions: GameEvent['conditions'], a: Actor, stance?: Stance, month = 0) {
  return (conditions.allOf ?? []).every(c => matches(a,stance,c,month)) && (!conditions.anyOf || conditions.anyOf.some(c => matches(a,stance,c,month)))
}
export function selectEvent(
  a: Actor,
  stance: Stance,
  month: number,
  npc: boolean,
  eventPool: readonly GameEvent[] = events,
  tagDefinitions: readonly ConsequenceTagDefinition[] = consequenceTagDefinitions,
): GameEvent | undefined {
  const tuning = country(a.countryId).gameplayTuning
  const pool = eventPool.filter(e => eligible(e,a,stance,month,tagDefinitions))
  const mandatory = pool.filter(e => {
    if (e.priority !== 'MANDATORY') return false
    if (e.id !== 'EVT_SNITCH_EXPOSED' && e.id !== 'EVT_SNITCH_EXPOSED_NON_GANG') return true
    const rollChance = hasActiveTag(a, 'SNITCH_KNOWN', month) ? .25 : .08
    return (a.countryId === 'US' || a.countryId === 'SV' || a.stats.respect < 45) && random(a) < rollChance
  })
  if (mandatory.length) {
    const maxWeight = Math.max(...mandatory.map(e => e.weight))
    return mandatory.find(e => e.weight === maxWeight)
  }
  let choices = pool.filter(e => e.priority !== 'MANDATORY')
  if (npc && a.status === 'IN_PRISON') {
    if (a.served % 12) return
    choices = choices.filter(e => tuning.specificEvents.includes(e.id) && !(e.tags ?? []).some(t => tuning.avoidEventTags.includes(t)))
    const preferred = choices.filter(e => (e.tags ?? []).some(t => tuning.preferredEventTags.includes(t)))
    if (preferred.length) choices = preferred
  } else if (random(a) >= (a.status === 'RELEASED' ? .25 : .22)) return
  if (!choices.length) return
  return weighted(choices,e => {
    const accel = evaluateEventTags(a, e.id, month, tagDefinitions).weightMultiplier
    if (!(e.tags ?? []).includes('VIOLENCE')) return e.weight * accel
    return e.weight * accel * (stance === 'LAY_LOW' ? .5 : 1) * tuning.violenceRate
  },a)
}
export function resolveChoice(
  a: Actor,
  e: GameEvent,
  choice: Choice,
  month: number,
  tagDefinitions: readonly ConsequenceTagDefinition[] = consequenceTagDefinitions,
) {
  const effects = choice.effects
  const stats = { ...effects.stats }
  if (choice.dynamicCost && stats.funds && stats.funds < 0) stats.funds = -choiceActualCost(choice, a.countryId)
  const peace = a.stats.respect >= 60 && a.stats.rehab >= 60
  if (stats.health && stats.health < 0 && (e.tags ?? []).includes('VIOLENCE')) {
    if (peace) stats.health *= .5
    if (e.id === 'EVT_RIOT_01' && a.stats.respect >= 60) stats.health *= .5
  }
  changeStats(a,stats)
  const flags = effects.flags
  if (flags?.gangTier !== undefined) a.flags.gangTier = flags.gangTier
  if (flags?.familySupport) {
    if (a.countryId === 'SV') {
      if (flags.familySupport < 0) a.flags.familySupport = clamp(a.flags.familySupport + flags.familySupport, 0, 3)
    } else {
      a.flags.familySupport = clamp(a.flags.familySupport + flags.familySupport, 0, 3)
    }
  }
  if (flags?.isSnitch !== undefined) a.flags.isSnitch = flags.isSnitch
  if (flags?.isWrongful !== undefined) a.flags.isWrongful = flags.isWrongful
  if (flags?.strikes) strike(a,flags.strikes)
  if (flags?.solitaryMonths) a.flags.solitaryMonths += flags.solitaryMonths
  if (choice.archetypeDelta) {
    for (const key of ARCHETYPE_TIE_BREAK_ORDER) {
      const delta = choice.archetypeDelta[key]
      if (delta !== undefined) {
        a.archetypeScores[key] = Math.max(0, (a.archetypeScores[key] ?? 0) + delta)
      }
    }
  }
  const dominant = getDominantArchetype(a.archetypeScores)
  let text = (dominant && choice.logByArchetype?.[dominant]) ? choice.logByArchetype[dominant]! : choice.log
  const special = effects.special
  if (special?.triggerRecidivism) a.status = 'RECIDIVIST'
  if (special?.wrongfulExonerateChance && a.flags.isWrongful && random(a) < special.wrongfulExonerateChance) {
    a.status = 'EXONERATED'
    text = 'Bản án đã bị hủy. Bạn được minh oan.'
  } else if (special?.sentenceReductionPercent) {
    const n = reduceSentence(a,special.sentenceReductionPercent)
    text += n > 0 ? ' Giảm ' + n + ' tháng.' : ' Đã chạm mức giảm án tối đa (50%).'
  }
  if (special?.useEscapeFormula) {
    const probability = clamp(.1 + a.stats.respect / 500 + a.stats.health / 500 - a.flags.strikes * .1,.05,.5)
    if (random(a) < probability) { a.status = 'ESCAPED'; text = 'Bạn đã trốn thoát.' }
    else if (special.failEffects) {
      const fail = special.failEffects
      changeStats(a,{health:fail.health})
      strike(a,fail.strikes)
      a.flags.solitaryMonths += fail.solitaryMonths
      increaseSentence(a,fail.addSentenceMonths)
      text = 'Vượt ngục thất bại. Tòa án tuyên tăng thêm ' + fail.addSentenceMonths + ' tháng án phạt.'
    }
  }
  if (special?.addSentenceMonths) {
    increaseSentence(a,special.addSentenceMonths)
    text += ' Tòa án tuyên tăng thêm ' + special.addSentenceMonths + ' tháng án phạt.'
  }
  a.recentEventCooldowns[e.id] = month
  const formattedTitle = formatCastText(e.title, a)
  const formattedText = formatCastText(text, a)
  a.majorEvents.push({month,title:formattedTitle,text:formattedText,eventId:e.id})
  applyChoiceTags(a, choice.tags, e.id, choice.text, month, tagDefinitions)
  assess(a)
  return formattedText
}
