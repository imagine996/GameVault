import { useMemo } from 'react'
import { discoverCover, discoverGames } from '../data/discover'
import { sourceRating } from '../data/source'
import type { Game } from '../data/games'

interface SearchPageProps {
  query: string
  libraryGames: Game[]
  onPlayGame: (game: Game) => void
  onOpenGame: (gameId: string) => void
}

const normalize = (value: string) => value.trim().toLowerCase()

export function SearchPage({
  query,
  libraryGames,
  onPlayGame,
  onOpenGame,
}: SearchPageProps) {
  const needle = normalize(query)

  const libraryMatches = useMemo(() => {
    if (!needle) return []
    return libraryGames.filter((game) =>
      [game.name, game.title, game.description, game.sub, ...(game.tags ?? [])]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(needle),
    )
  }, [libraryGames, needle])

  const discoverMatches = useMemo(() => {
    if (!needle) return []
    return discoverGames.filter((game) =>
      [game.name, game.summary, ...game.genres, ...game.platforms]
        .join(' ')
        .toLowerCase()
        .includes(needle),
    )
  }, [needle])

  const total = libraryMatches.length + discoverMatches.length

  return (
    <div className="search-page">
      <div className="search-shell">
        <header className="search-header">
          <div>
            <span className="search-kicker">SEARCH</span>
            <h1>{query.trim() ? `搜索：${query.trim()}` : '搜索'}</h1>
            <p>
              {query.trim()
                ? `在游戏库和发现页中找到 ${total} 个结果`
                : '输入游戏名、类型、标签或关键词，搜索游戏库和发现页。'}
            </p>
          </div>
          <div className="search-mark">⌕</div>
        </header>

        {!query.trim() ? (
          <div className="search-empty">
            <div className="search-empty-icon">⌕</div>
            <strong>开始搜索</strong>
            <span>可以搜索游戏名、类型、标签或关键词。</span>
          </div>
        ) : total === 0 ? (
          <div className="search-empty">
            <div className="search-empty-icon">⌕</div>
            <strong>没有找到「{query.trim()}」</strong>
            <span>换一个关键词试试，或者到发现页浏览全部游戏。</span>
          </div>
        ) : (
          <div className="search-results">
            {libraryMatches.length > 0 && (
              <section className="search-section">
                <div className="search-section-head">
                  <h2>游戏库</h2>
                  <span>{libraryMatches.length} 个</span>
                </div>
                <div className="search-library-list">
                  {libraryMatches.map((game) => (
                    <button
                      className="search-library-card"
                      key={game.id}
                      onClick={() => onPlayGame(game)}
                    >
                      <div className="search-library-cover">
                        {game.image ? (
                          <img src={game.image} alt={game.name} />
                        ) : (
                          <span>{game.initial ?? game.name.slice(0, 1)}</span>
                        )}
                      </div>
                      <div className="search-library-copy">
                        <strong>{game.name}</strong>
                        <span>{game.tags?.join(' · ') || '本地游戏'}</span>
                        <small>
                          {game.installed ? `已安装 · ${game.playtime ?? 0} 小时` : '未安装'}
                        </small>
                      </div>
                      <span className={`search-library-action ${game.installed ? 'ready' : ''}`}>
                        {game.installed ? '启动' : '未安装'}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {discoverMatches.length > 0 && (
              <section className="search-section">
                <div className="search-section-head">
                  <h2>发现游戏</h2>
                  <span>{discoverMatches.length} 个</span>
                </div>
                <div className="search-discover-grid">
                  {discoverMatches.map((game) => (
                    <button
                      className="search-discover-card"
                      key={game.id}
                      onClick={() => onOpenGame(game.id)}
                    >
                      <div className="search-discover-cover">
                        <img
                          src={discoverCover(game.coverId)}
                          alt={game.name}
                          onError={(event) => {
                            event.currentTarget.style.display = 'none'
                          }}
                        />
                        <span>{game.name.slice(0, 1)}</span>
                        <b>{sourceRating(game.id) ?? '—'}</b>
                      </div>
                      <strong>{game.name}</strong>
                      <span>
                        {game.releaseDate.slice(0, 4)} · {game.genres.slice(0, 2).join(' / ')}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
