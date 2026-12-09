import type { Game } from '../data/games'

interface GameGridProps {
  games: Game[]
  selectedId: string
  onSelect: (game: Game) => void
  onPlay: (game: Game) => void
  onShowAll: () => void
  empty: boolean
}

export function GameGrid({ games, selectedId, onSelect, onPlay, onShowAll, empty }: GameGridProps) {
  return (
    <section className="library">
      <div className="section-head">
        <div className="section-title">
          <span className="small-icon">▦</span>
          <span>我的游戏库</span>
        </div>
        <button className="see-all" onClick={onShowAll}>
          全部游戏&nbsp; ›
        </button>
      </div>

      <div className="game-grid" id="gameGrid">
        {games.map((game) => (
          <article
            key={game.id}
            className={`game-card ${selectedId === game.id ? 'selected' : ''}`}
            data-name={game.name}
            data-tags={game.tags.join(' ')}
            onClick={() => onSelect(game)}
          >
            {game.image ? (
              <img src={game.image} alt={game.name} />
            ) : (
              <div className="game-cover-fallback" style={{ background: game.cover }}>
                <span>{game.initial}</span>
              </div>
            )}
            <span className={`card-status ${game.online ? 'online' : ''}`} />
            <button
              className="play-now"
              aria-label="启动游戏"
              onClick={(event) => {
                event.stopPropagation()
                onPlay(game)
              }}
            >
              ▶
            </button>
            <div className="card-info">
              <div className="card-name">{game.name}</div>
              <div className="card-meta" style={game.online ? { color: '#b8c48b' } : undefined}>
                {game.meta}
              </div>
            </div>
          </article>
        ))}
      </div>

      <div className="empty" style={{ display: empty ? 'block' : 'none' }}>
        没有找到匹配的游戏
      </div>
    </section>
  )
}
