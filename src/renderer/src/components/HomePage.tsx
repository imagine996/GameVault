import { Hero } from './Hero'
import type { Game } from '../data/games'
import { ChevronRightIcon, ClockIcon, LibraryIcon, PlayIcon, SparkleIcon } from './Icons'

interface HomePageProps {
  games: Game[]
  recommendations: Game[]
  selectedGame: Game | null
  onSelectGame: (game: Game) => void
  onPlayGame: (game: Game) => void
  onOpenLibrary: () => void
  onOpenLibraryGame: (game: Game) => void
  onOpenDiscover: () => void
  onOpenGame: (gameId: string) => void
  totalHours: number
  installedCount: number
  query: string
}

function formatLastPlayed(timestamp: string): string {
  return timestamp || '未记录'
}

export function HomePage({
  games,
  recommendations,
  selectedGame,
  onSelectGame,
  onPlayGame,
  onOpenLibrary,
  onOpenLibraryGame,
  onOpenDiscover,
  onOpenGame,
  totalHours,
  installedCount,
  query,
}: HomePageProps) {
  const keyword = query.trim().toLowerCase()
  const matches = (game: Game) =>
    !keyword || `${game.name} ${game.title} ${game.tags.join(' ')}`.toLowerCase().includes(keyword)
  const recent = games.filter((game) => game.installed && matches(game)).slice(0, 4)

  return (
    <div className="home-page">
      <div className="home-top">
        <Hero
          game={selectedGame}
          kicker="继续游戏"
          onPlay={() => selectedGame && onPlayGame(selectedGame)}
          onMore={() => selectedGame && onSelectGame(selectedGame)}
        />

        <aside className="home-summary">
          <div className="home-summary-head">
            <span className="ico-inline">
              <ClockIcon size={14} />
              游戏时间摘要
            </span>
            <span className="home-summary-sub">本机数据</span>
          </div>
          <div className="home-summary-main">
            <strong>{totalHours.toFixed(1)}</strong>
            <span>小时</span>
          </div>
          <div className="home-summary-grid">
            <div>
              <strong>{games.length}</strong>
              <span>游戏总数</span>
            </div>
            <div>
              <strong>{installedCount}</strong>
              <span>已安装</span>
            </div>
            <div>
              <strong>{recent.length}</strong>
              <span>最近游玩</span>
            </div>
          </div>
          <div className="home-summary-foot">
            {selectedGame
              ? `最近：${selectedGame.name} · ${selectedGame.lastPlayed}`
              : '暂无最近游玩记录'}
          </div>
        </aside>
      </div>

      <section className="home-section">
        <div className="home-section-head">
          <div className="home-section-title">
            <span className="home-section-mark">
              <LibraryIcon size={15} />
            </span>
            最近游玩
          </div>
          <button className="home-section-link ico-inline-tight" onClick={onOpenLibrary}>
            <span>进入游戏库</span>
            <ChevronRightIcon size={13} />
          </button>
        </div>

        {recent.length > 0 ? (
          <div className="home-game-row">
            {recent.map((game) => (
              <article
                key={game.id}
                className={`home-game-card ${selectedGame?.id === game.id ? 'active' : ''}`}
                onClick={() => onOpenLibraryGame(game)}
              >
                <div className="home-game-cover">
                  {game.image ? (
                    <img src={game.image} alt={game.name} />
                  ) : (
                    <div className="home-game-cover-fallback" style={{ background: game.cover }}>
                      {game.initial}
                    </div>
                  )}
                  <button
                    className="home-game-play"
                    aria-label={`启动 ${game.name}`}
                    onClick={(event) => {
                      event.stopPropagation()
                      onPlayGame(game)
                    }}
                  >
                    <PlayIcon size={12} filled />
                  </button>
                </div>
                <div className="home-game-name">{game.name}</div>
                <div className="home-game-meta">最近：{formatLastPlayed(game.lastPlayed)}</div>
              </article>
            ))}
          </div>
        ) : (
          <div className="home-empty">还没有最近游玩的游戏</div>
        )}
      </section>

      <section className="home-section">
        <div className="home-section-head">
          <div className="home-section-title">
            <span className="home-section-mark">
              <SparkleIcon size={15} />
            </span>
            为你推荐
          </div>
          <button className="home-section-link ico-inline-tight" onClick={onOpenDiscover}>
            <span>发现更多</span>
            <ChevronRightIcon size={13} />
          </button>
        </div>

        <div className="home-game-row">
          {recommendations.filter(matches).map((game) => (
            <article
              key={game.id}
              className="home-game-card home-recommend-card"
              onClick={() => onOpenGame(game.id)}
              title={game.recommendReason}
            >
              <div className="home-game-cover">
                {game.image ? (
                  <img src={game.image} alt={game.name} />
                ) : (
                  <div className="home-game-cover-fallback" style={{ background: game.cover }}>
                    {game.initial}
                  </div>
                )}
                <span className="home-recommend-badge">推荐</span>
              </div>
              <div className="home-game-name">{game.name}</div>
              <div className="home-recommend-reason">{game.recommendReason}</div>
              <div className="home-game-meta">{game.tags.slice(0, 2).join(' · ')}</div>
            </article>
          ))}
        </div>
      </section>

    </div>
  )
}
