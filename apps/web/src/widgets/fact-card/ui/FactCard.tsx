import { useStore } from 'zustand'
import { country, factFor, gameSession, type CountryId, type FactGroup } from '../../../entities/game-session'
import './fact.css'

const groupLabels: Record<FactGroup, string> = {
  POPULATION: 'Quy mô & mật độ giam giữ',
  PRISON_LIFE: 'Điều kiện giam giữ & thăm gặp',
  REINTEGRATION: 'Tái hòa nhập & tái phạm',
  LEGAL: 'Quy định pháp lý & giảm án',
}

interface Props {
  countryId: CountryId
  group: FactGroup
  title?: string
}

export function FactCard({ countryId, group, title }: Props) {
  const showFacts = useStore(gameSession, s => s.run?.settings.showRealWorldFacts ?? true)
  if (!showFacts) return null

  const fact = factFor(countryId, group)
  const countryName = country(countryId).name

  return (
    <aside className="card fact-card" aria-label={`Dữ liệu thực tế về ${countryName}`}>
      <header className="fact-head">
        <span className="fact-badge">{groupLabels[group]}</span>
        <span className="fact-country">{countryName}</span>
      </header>
      {title && <h3 className="fact-title">{title}</h3>}
      <p className="fact-body">{fact.text}</p>
      <div className="fact-meta">
        <span>Mốc thống kê: <strong>{fact.date}</strong></span>
        <span>Kiểm chứng: {fact.checked}</span>
      </div>
      {fact.sources.length > 0 && (
        <ul className="fact-sources">
          {fact.sources.map(src => (
            <li key={src.id}>
              <a href={src.url} target="_blank" rel="noopener noreferrer">
                {src.name} ↗
              </a>
            </li>
          ))}
        </ul>
      )}
      <p className="fact-divider">
        Số liệu nghiên cứu thực tế — tách biệt hoàn toàn với hệ số cân bằng gameplay.
      </p>
    </aside>
  )
}
