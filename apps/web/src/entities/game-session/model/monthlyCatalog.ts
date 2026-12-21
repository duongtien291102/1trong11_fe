import { z } from 'zod'

const probability = z.number().min(0).max(1)
const stance = z.enum(['HARD_LABOR','TRAIN_STUDY','SOCIALIZE','LAY_LOW'])
const countries = z.array(z.enum(['VN','SV','US','NO']))
const clause = z.strictObject({
  countries: countries.optional(), excludedCountries: countries.optional(), stance: stance.optional(),
  isSnitch: z.boolean().optional(), isWrongful: z.boolean().optional(),
  maxFamilySupport: z.number().optional(), minFamilySupport: z.number().optional(),
  minHealth: z.number().optional(), maxHealth: z.number().optional(), maxSanity: z.number().optional(),
  minFunds: z.number().optional(), minRespect: z.number().optional(), maxRespect: z.number().optional(),
  minGangTier: z.number().optional(), minRehab: z.number().optional(), maxRehab: z.number().optional(),
  minSentenceRemaining: z.number().optional(), maxSentenceRemaining: z.number().optional(),
})
export const minorSchema = z.object({
  id: z.string().min(1), text: z.string().min(1),
  effects: z.strictObject({ health:z.number(), sanity:z.number(), respect:z.number(), rehab:z.number(), funds:z.number() }).partial(),
})
const conditional = minorSchema.extend({
  conditions: z.object({ allOf:z.array(clause).optional(), anyOf:z.array(clause).optional() }).optional(),
})
export const ambientSchema = conditional.extend({ weight:z.number().positive() })
export const passiveSchema = conditional.extend({ stance, chance:probability })
const month = z.number().int().min(1).max(12)
export const seasonalSchema = conditional.extend({
  monthRange:z.tuple([month,month]).refine(([start,end]) => start <= end),
})
export const monthlyConfigSchema = z.object({
  microEventChance:probability, passiveEventChance:probability, seasonalEventChance:probability, ambientEventChance:probability,
  ambientEventsPerMonth:z.tuple([z.number().int().nonnegative(),z.number().int().nonnegative()]).refine(([min,max]) => min <= max),
  // Pacing knobs for the single-player main-event cadence (optional so older catalogs still parse).
  majorEventChance:probability.optional(), majorEventChanceReleased:probability.optional(),
  minQuietMonthsBetweenMajor:z.number().int().nonnegative().optional(),
  minorRepeatWindowMonths:z.number().int().nonnegative().optional(),
})
export const monthlyCatalogSchema = z.object({
  micros:z.array(minorSchema).min(1), ambient:z.array(ambientSchema).min(1),
  passive:z.array(passiveSchema).min(1), seasonal:z.array(seasonalSchema).min(1),
  monthlyConfig:monthlyConfigSchema,
})
