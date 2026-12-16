import { useState } from 'react'
import dots from '../assets/land-dots.png'

const places = [
  { name: 'Hoa Kỳ', code: 'US', lon: -98, lat: 38 },
  { name: 'El Salvador', code: 'SV', lon: -89, lat: 14 },
  { name: 'Na Uy', code: 'NO', lon: 10, lat: 64 },
  { name: 'Việt Nam', code: 'VN', lon: 107, lat: 16 },
]

export function WorldMap() {
  const [selected, setSelected] = useState(places[3]!)
  return <figure className="world-map" aria-label="Vị trí bốn quốc gia trong thiết kế mô phỏng">
    <div className="map-land">
      <img src={dots} width="1080" height="420" alt="" />
      {places.map(place => <button key={place.code} type="button" className="pin"
        style={{ left: (place.lon + 180) / 360 * 100 + '%', top: (83 - place.lat) / 140 * 100 + '%' }}
        aria-label={place.name} aria-pressed={selected === place} onClick={() => setSelected(place)}>
        {selected === place && <span>{place.name}</span>}
      </button>)}
    </div>
    <figcaption>{places.map(place => <button type="button" key={place.code} aria-pressed={selected === place}
      onClick={() => setSelected(place)}>{place.name}</button>)}</figcaption>
  </figure>
}
