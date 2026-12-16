const ALLOWED_TUNING_KEYS = new Set([
  'difficulty',
  'spawnWeight',
  'warningText',
  'monthlyDecay',
  'violenceRate',
  'sentenceReviewMod',
  'paroleMod',
  'minSentenceRatioForReview',
  'minSentenceRatioForParole',
  'recidivismGameplayChance',
  'recidivismBaseRate',
  'legalCostMultiplier',
  'features',
  'specificEvents',
  'preferredEventTags',
  'avoidEventTags',
])

function stripInternalKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stripInternalKeys)
  if (value && typeof value === 'object') {
    const cleaned: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(value)) {
      if (!k.startsWith('_')) {
        cleaned[k] = stripInternalKeys(v)
      }
    }
    return cleaned
  }
  return value
}

export function flattenCountry<T extends Record<string, unknown>>(rawCountry: T): Record<string, unknown> {
  if (!rawCountry || typeof rawCountry !== 'object') return rawCountry

  const cleanTop = stripInternalKeys(rawCountry) as Record<string, unknown>
  const cleanTuning = stripInternalKeys(rawCountry.gameplayTuning ?? {}) as Record<string, unknown>
  const cleanBaseline = stripInternalKeys(rawCountry.realityBaseline ?? {}) as Record<string, unknown>

  const flattened: Record<string, unknown> = {
    id: cleanTop.id,
    name: cleanTop.name,
  }

  for (const key of ALLOWED_TUNING_KEYS) {
    if (key in cleanTop) {
      flattened[key] = cleanTop[key]
    }
  }

  for (const key of ALLOWED_TUNING_KEYS) {
    if (key in cleanTuning) {
      if (key in flattened && JSON.stringify(flattened[key]) !== JSON.stringify(cleanTuning[key])) {
        console.warn(`[flattenCountry] Key conflict on "${String(rawCountry.id)}.${key}" — preferring gameplayTuning.`)
      }
      flattened[key] = cleanTuning[key]
    }
  }

  const reviewMod = flattened.sentenceReviewMod ?? flattened.paroleMod ?? 1.0
  flattened.sentenceReviewMod = reviewMod
  flattened.paroleMod = reviewMod

  const minRatio = flattened.minSentenceRatioForReview ?? flattened.minSentenceRatioForParole ?? 0.5
  flattened.minSentenceRatioForReview = minRatio
  flattened.minSentenceRatioForParole = minRatio

  const recidivismChance = flattened.recidivismGameplayChance ?? flattened.recidivismBaseRate ?? 0.3
  flattened.recidivismGameplayChance = recidivismChance
  flattened.recidivismBaseRate = recidivismChance

  flattened.realityBaseline = cleanBaseline
  flattened.gameplayTuning = cleanTuning

  return flattened
}
