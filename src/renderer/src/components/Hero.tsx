import heroArt from '../assets/01-hero.jpg'
import type { Game } from '../data/games'
import { sourceRating } from '../data/source'
import { MoreIcon, PlayIcon, StarIcon } from './Icons'

interface HeroProps {
  game: Game | null
  onPlay: () => void
  onMore: () => void
  kicker?: string
}

export function Hero({ game, onPlay, onMore, kicker: kickerProp }: HeroProps) {
  const title = game?.title ?? 'REBIRTH'
  const sub = game?.sub ?? '在命运的尽头，重写你的传奇'
  const kicker = kickerProp ?? (game ? 'FEATURED TITLE' : 'THE ETERNAL')
  const tags = game?.tags ?? ['动作', 'RPG', '开放世界']
  const compact = title.length > 14
  const rating = game?.igdbSlug ? sourceRating(game.igdbSlug) : null

  return (
    <section className="hero">
      <img className="hero-cover" src={heroArt} alt="" draggable={false} />
      <div className="hero-copy">
        <div className="hero-kicker">{kicker}</div>
        <h1 className={`hero-title ${compact ? 'compact' : ''}`}>{title}</h1>
        <p className="hero-sub">{sub}</p>
        <div className="hero-meta">
          <span className="hero-rating ico-inline-tight">
            <StarIcon size={11} filled />
            {rating ?? '—'} <small>评分</small>
          </span>
          {tags.slice(0, 3).map((tag) => (
            <span key={tag}>{tag}</span>
          ))}
          <span>{game ? (game.installed ? '已安装' : '未安装') : '2024'}</span>
        </div>
        <div className="hero-actions">
          <button className="primary" id="heroPlay" onClick={onPlay}>
            <PlayIcon size={14} filled />
            <span>{game && !game.installed ? '安装游戏' : '开始游戏'}</span>
          </button>
          <button className="round-btn" id="heroMore" onClick={onMore} aria-label="更多操作">
            <MoreIcon size={17} />
          </button>
        </div>
      </div>
      <div className="hero-dots">
        <span />
        <span />
        <span />
        <span />
        <span />
      </div>
    </section>
  )
}
