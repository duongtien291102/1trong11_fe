import { country, facts, sources } from './catalog.ts'
import type { CountryId, FactGroup } from './types.ts'

interface Evidence { sourceIds?: string[]; referenceDate?: string; referenceYear?: number; referencePeriod?: string; since?: string; abolitionDate?: string; cohort?: string; status?: string; value?: number | null; note?: string }
const fields: Record<CountryId,Record<FactGroup,string>> = {
  US: { POPULATION:'population', PRISON_LIFE:'safetyAndViolence', LEGAL:'legalFramework', REINTEGRATION:'recidivism' },
  VN: { POPULATION:'population', PRISON_LIFE:'familyContact', LEGAL:'paroleAndAmnestyPolicy', REINTEGRATION:'recidivism' },
  SV: { POPULATION:'population', PRISON_LIFE:'familyContact', LEGAL:'emergencyRegime', REINTEGRATION:'recidivism' },
  NO: { POPULATION:'population', PRISON_LIFE:'systemPhilosophy', LEGAL:'systemPhilosophy', REINTEGRATION:'recidivism' },
}

export function factFor(id: CountryId, group: FactGroup, slot?: string) {
  const baseline = country(id).realityBaseline
  const evidence = (baseline as unknown as Record<string,Evidence>)[fields[id][group]]!
  const missing = evidence.value === null || !evidence.sourceIds?.length

  const matchingDone = facts.filter(f => f.countryId === id && f.category === group && f.collectionStatus === 'DONE')
  const picked = (slot ? matchingDone.find(f => f.displaySlot === slot) : undefined) ?? matchingDone[0]

  if (picked && !missing) {
    return {
      group,
      verified: picked.status === 'verified',
      text: picked.text,
      date: picked.referenceDate || 'Chưa ghi mốc thống kê',
      checked: baseline.lastVerified,
      sources: sources.filter(s => picked.sourceIds.includes(s.id)),
    }
  }

  const date = evidence.referenceDate ?? evidence.referencePeriod ?? evidence.referenceYear ?? evidence.abolitionDate ?? evidence.since ?? evidence.cohort
  return {
    group,
    verified: !missing && evidence.status === 'verified',
    text: missing ? 'Chưa có dữ liệu đối chiếu. ' + (evidence.note ?? 'Chưa có nguồn và định nghĩa tương đương.') : baseline.factSnippets[group],
    date: date ? String(date) : 'Chưa ghi mốc thống kê',
    checked: baseline.lastVerified,
    sources: sources.filter(s => evidence.sourceIds?.includes(s.id)),
  }
}
