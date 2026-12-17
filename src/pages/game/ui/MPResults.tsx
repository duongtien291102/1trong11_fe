import type { PublicPlayerView } from '../../../entities/game-session'

const outcomes: Record<PublicPlayerView['status'], string> = {
  in_prison: 'Còn thụ án', released: 'Đã mãn hạn', deceased: 'Đã qua đời',
  escaped: 'Đã trốn thoát', exonerated: 'Được minh oan', recidivist: 'Tái phạm', kicked: 'Đã rời phòng do bỏ phiếu',
}

export function MPResults({ players, myId }: { players: PublicPlayerView[]; myId: string }) {
  return <div className="mp-results">
    {players.map(player => (
      <article key={player.id}>
        <h2>{player.name} {player.id === myId && <span className="mp-badge-self">Bạn</span>}</h2>
        <p>{outcomes[player.status]}</p>
        <dl>
          <div><dt>Tháng đã chơi</dt><dd>{player.currentMonth}</dd></div>
          <div><dt>Sức khỏe</dt><dd>{player.health}</dd></div>
          <div><dt>Uy tín</dt><dd>{player.respect}</dd></div>
        </dl>
      </article>
    ))}
  </div>
}
