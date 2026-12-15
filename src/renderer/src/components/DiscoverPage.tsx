import { useEffect, useMemo, useState } from 'react'
import {
  discoverCover,
  discoverGames,
  discoverGenres,
  discoverHero,
  type DiscoverGame,
} from '../data/discover'
import { sourceRating } from '../data/source'
import {
  fetchCatalogGame,
  fetchDailyGames,
  listCatalogGames,
  type CatalogGame,
} from '../api/catalog'
import {savedGames,saveGames} from '../data/personal'
import { ModOverlay } from './ModEntry'
import { ResourcePanel } from './ResourcePanel'
import { DiscussionPanel } from './DiscussionPanel'
import { GameApproval } from './GameApproval'
import type { AssetKind } from '../api/client'
import {
  discoverRequirements,
  requirementFields,
  type PcRequirement,
} from '../data/requirements'
import {
  BoxIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CommunityIcon,
  DownloadIcon,
  ExternalLinkIcon,
  HeartIcon,
  PackageIcon,
  SaveIcon,
  SlidersIcon,
} from './Icons'

interface DiscoverPageProps {
  navigate:(page:string)=>void
  query: string
  notify: (message: string) => void
  onOpenLibrary: () => void
  onOpenAccount: () => void
  initialGameId?: string
}

type SortKey = 'popular' | 'new' | 'rating'

const SORTS: Array<{ key: SortKey; label: string }> = [
  { key: 'popular', label: '热度优先' },
  { key: 'new', label: '最新发行' },
  { key: 'rating', label: '评分最高' },
]

const FEATURED_COUNT = 3
const USE_CLOUD_CATALOG = true

function pickDailyFeatured(dayKey: string): DiscoverGame[] {
  if (discoverGames.length === 0) return []
  const dayNumber = Math.floor(new Date(`${dayKey} 00:00:00`).getTime() / 86_400_000)
  const start = Math.abs(dayNumber * FEATURED_COUNT) % discoverGames.length
  return Array.from({ length: Math.min(FEATURED_COUNT, discoverGames.length) }, (_, index) =>
    discoverGames[(start + index) % discoverGames.length],
  )
}

const year = (date: string) => date.slice(0, 4)
const fullDate = (date: string) => {
  const [y, m, d] = date.split('-')
  return `${y} 年 ${Number(m)} 月 ${Number(d)} 日`
}

function fromCatalog(game: CatalogGame): DiscoverGame {
  return {
    id: game.id,
    name: game.name,
    coverId: '',
    genres: game.genres,
    releaseDate: game.releaseDate,
    summary: game.summary,
    platforms: game.platforms,
    coverUrl: game.coverUrl ?? undefined,
    heroUrl: game.heroUrl ?? undefined,
    rating: game.rating,
  }
}

const ratingFor = (game: DiscoverGame) => game.rating ?? sourceRating(game.id)
const coverFor = (game: DiscoverGame) =>
  game.coverUrl || discoverCover(game.coverId)
const heroFor = (game: DiscoverGame) =>
  game.heroUrl || discoverHero(game.heroId ?? game.coverId)

export function DiscoverPage({
  navigate,
  query,
  notify,
  onOpenLibrary,
  onOpenAccount,
  initialGameId,
}: DiscoverPageProps) {
  const [genre, setGenre] = useState('全部')
  const [yearFilter, setYearFilter] = useState('全部')
  const [sort, setSort] = useState<SortKey>('popular')
  const [heroIndex, setHeroIndex] = useState(0)
  const [dayKey, setDayKey] = useState(() => new Date().toLocaleDateString('sv-SE'))
  const [detail, setDetail] = useState<DiscoverGame | null>(() =>
    initialGameId ? discoverGames.find((game) => game.id === initialGameId) ?? null : null,
  )
  const [assetPanel, setAssetPanel] = useState<AssetKind | null>(null)
  const [discussionOpen, setDiscussionOpen] = useState(false)
  const [wishlist, setWishlist] = useState<Set<string>>(()=>new Set(savedGames().map(g=>g.id)))
  const [remoteGames, setRemoteGames] = useState<DiscoverGame[] | null>(null)
  const [remoteTotal, setRemoteTotal] = useState(0)
  const [remotePage, setRemotePage] = useState(1)
  const [remoteHasMore, setRemoteHasMore] = useState(false)
  const [dailyGames, setDailyGames] = useState<DiscoverGame[] | null>(null)

  const featured = useMemo(
    () => (USE_CLOUD_CATALOG && dailyGames?.length ? dailyGames : pickDailyFeatured(dayKey)),
    [dailyGames, dayKey],
  )
  const hero = featured.length ? featured[heroIndex % featured.length] : undefined

  const localGames = useMemo(() => {
    const keyword = query.trim().toLowerCase()
    const list = discoverGames.filter((game) => {
      const matchesGenre = genre === '全部' || game.genres.includes(genre)
      const matchesYear =
        yearFilter === '全部' || game.releaseDate.startsWith(yearFilter)
      const matchesQuery =
        !keyword ||
        `${game.name} ${game.genres.join(' ')} ${game.platforms.join(' ')}`
          .toLowerCase()
          .includes(keyword)
      return matchesGenre && matchesYear && matchesQuery
    })
    if (sort === 'popular') return list
    return [...list].sort((a, b) => {
      if (sort === 'new') return b.releaseDate.localeCompare(a.releaseDate)
      return (sourceRating(b.id) ?? 0) - (sourceRating(a.id) ?? 0)
    })
  }, [genre, query, sort, yearFilter])

  const games = USE_CLOUD_CATALOG ? remoteGames ?? localGames : localGames

  useEffect(() => {
    if (!USE_CLOUD_CATALOG) return
    let active = true
    fetchDailyGames()
      .then((list) => {
        if (active) setDailyGames(list.map(fromCatalog))
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!USE_CLOUD_CATALOG) return
    let active = true
    const timer = window.setTimeout(() => {
      listCatalogGames({
        page: 1,
        limit: 60,
        q: query.trim(),
        genre,
        year: yearFilter,
        sort,
      })
        .then((data) => {
          if (!active) return
          setRemoteGames(data.games.map(fromCatalog))
          setRemoteTotal(data.total)
          setRemotePage(1)
          setRemoteHasMore(data.hasMore)
          if (initialGameId && !detail) {
            const match = data.games.find((game) => game.id === initialGameId)
            if (match) setDetail(fromCatalog(match))
          }
        })
        .catch(() => {
          if (active) {
            setRemoteGames(null)
            setRemoteTotal(0)
          }
        })
    }, 250)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [genre, initialGameId, query, sort, yearFilter])

  useEffect(() => {
    const timer = window.setInterval(() => {
      setDayKey(new Date().toLocaleDateString('sv-SE'))
    }, 60_000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    setHeroIndex(0)
  }, [dayKey])

  useEffect(() => {
    if (!initialGameId) return
    const local = discoverGames.find((game) => game.id === initialGameId)
    if (local) {
      setDetail(local)
      return
    }
    let active = true
    fetchCatalogGame(initialGameId)
      .then((game) => {
        if (active) setDetail(fromCatalog(game))
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [initialGameId])

  useEffect(() => {
    if (detail || featured.length <= 1) return
    const timer = window.setInterval(() => {
      if (!document.hidden) setHeroIndex((current) => (current + 1) % featured.length)
    }, 9_000)
    return () => window.clearInterval(timer)
  }, [featured.length, detail])

  useEffect(() => {
    if (!detail) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDetail(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [detail])

  const toggleWishlist = (game: DiscoverGame) => {
    const list=savedGames()
    const remove=list.some(g=>g.id===game.id)
    const next=remove?list.filter(g=>g.id!==game.id):[{id:game.id,name:game.name,image:coverFor(game)},...list]
    try{
      saveGames(next)
      setWishlist(new Set(next.map(g=>g.id)))
      notify((remove?'已取消收藏':'已收藏到个人中心')+'「'+game.name+'」')
    }catch{notify('本机存储不足，无法更新收藏')}
  }

  const loadMoreGames = async () => {
    if (!remoteGames || !remoteHasMore) return
    const nextPage = remotePage + 1
    try {
      const data = await listCatalogGames({
        page: nextPage,
        limit: 60,
        q: query.trim(),
        genre,
        year: yearFilter,
        sort,
      })
      setRemoteGames((current) => [
        ...(current ?? []),
        ...data.games.map(fromCatalog),
      ])
      setRemotePage(nextPage)
      setRemoteHasMore(data.hasMore)
    } catch {
      notify('更多游戏加载失败')
    }
  }

  const switchHero = (direction: number) => {
    if (featured.length === 0) return
    setHeroIndex((current) => (current + direction + featured.length) % featured.length)
  }

  const importLocalInstaller = async () => {
    try {
      const result = await window.api.library.importLocal()
      if (result.canceled) return
      if (result.kind === 'installer') {
        notify(`已打开安装程序：${result.name ?? ''}`)
      } else if (result.kind === 'archive') {
        notify(`已解压到：${result.path ?? ''}`)
      }
    } catch (error) {
      notify(error instanceof Error ? error.message : String(error))
    }
  }

  if (detail) {
    const detailRating = ratingFor(detail)
    const requirements = discoverRequirements[detail.id]
    return (
      <div className="discover-page discover-detail-page">
        <button className="discover-back" onClick={() => setDetail(null)}>
          <ChevronLeftIcon size={15} />
          <span>返回发现</span>
        </button>

        <section className="discover-detail-hero">
          <img
            className="discover-detail-image"
            src={heroFor(detail)}
            alt=""
            draggable={false}
          />
          <div className="discover-detail-shade" />
          <div className="discover-detail-hero-copy">
            <div className="discover-detail-kicker">GAME DETAIL</div>
            <h1>{detail.name}</h1>
            <div className="discover-detail-tags">
              {detail.genres.map((item) => (
                <span key={item}>{item}</span>
              ))}
            </div>
          </div>
        </section>

        <div className="discover-detail-layout">
          <main className="discover-detail-main">
            <div className="discover-detail-actions">
              <button
                className="discover-detail-action"
                onClick={() => setAssetPanel('mod')}
              >
                <BoxIcon size={14} />
                <span>MOD</span>
              </button>
              <button
                className="discover-detail-action"
                onClick={() => setAssetPanel('save')}
              >
                <SaveIcon size={14} />
                <span>存档</span>
              </button>
              <button
                className="discover-detail-action"
                onClick={() => setAssetPanel('trainer')}
              >
                <SlidersIcon size={14} />
                <span>修改器</span>
              </button>
              <button
                className="discover-detail-action"
                onClick={() => setDiscussionOpen(true)}
              >
                <CommunityIcon size={14} />
                <span>讨论</span>
              </button>
            </div>

            <section className="discover-detail-block">
              <h2>游戏简介</h2>
              <p>{detail.summary}</p>
            </section>

            <section className="discover-detail-block">
              <h2>发行信息</h2>
              <div className="discover-facts">
                <div>
                  <span>发行时间</span>
                  <strong>{fullDate(detail.releaseDate)}</strong>
                </div>
                <div>
                  <span>平台</span>
                  <strong>{detail.platforms.join(' / ')}</strong>
                </div>
                <div>
                  <span>类型</span>
                  <strong>{detail.genres.join(' / ')}</strong>
                </div>
              </div>
            </section>

            <section className="discover-detail-block">
              <h2>配置要求</h2>
              {requirements ? (
                <div className="discover-requirements">
                  {(
                    [
                      ['最低配置', requirements.minimum],
                      ['推荐配置', requirements.recommended],
                    ] as Array<[string, PcRequirement]>
                  ).map(([label, requirement]) => (
                    <div className="discover-requirement" key={label}>
                      <h3>{label}</h3>
                      <dl>
                        {requirementFields.map((field) => (
                          <div key={field.key}>
                            <dt>{field.label}</dt>
                            <dd>{requirement[field.key]}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="discover-req-empty">该游戏配置要求暂未收录，请以商店页面为准。</p>
              )}
            </section>
          </main>

          <aside className="discover-detail-side">
            <div className="discover-detail-cover">
              <img
                src={coverFor(detail)}
                alt={detail.name}
                onError={(event) => {
                  event.currentTarget.style.display = 'none'
                }}
              />
              <span>{detail.name.slice(0, 1)}</span>
            </div>
            <div className="discover-detail-rating">
              <strong>{detailRating ?? '—'}</strong>
              <span>评分</span>
            </div>
            <GameApproval
              gameId={detail.id}
              notify={notify}
              onRequireAuth={onOpenAccount}
            />
            <button className="discover-detail-get" onClick={() => setAssetPanel('resource')}>
              <DownloadIcon size={15} />
              <span>获取资源</span>
            </button>
            <button
              className="discover-detail-store"
              onClick={() =>
                window.open(
                  `https://store.steampowered.com/search/?term=${encodeURIComponent(detail.name)}`,
                  '_blank',
                )
              }
            >
              <ExternalLinkIcon size={14} />
              <span>正版购买</span>
            </button>
            <button className="discover-detail-local" onClick={() => void importLocalInstaller()}>
              <PackageIcon size={14} />
              <span>添加本地安装包</span>
            </button>
            <button
              className={`discover-detail-fav ${wishlist.has(detail.id) ? 'active' : ''}`}
              onClick={() => toggleWishlist(detail)}
            >
              <HeartIcon size={14} filled={wishlist.has(detail.id)} />
              <span>{wishlist.has(detail.id) ? '已收藏' : '收藏'}</span>
            </button>
          </aside>
        </div>

        {assetPanel === 'mod' && (
          <ModOverlay gameId={detail.id} gameName={detail.name} art={heroFor(detail)} notify={notify}
            onClose={() => setAssetPanel(null)} onRequireAuth={onOpenAccount} />
        )}
        {assetPanel && assetPanel !== 'mod' && (
          <ResourcePanel
            gameId={detail.id}
            gameName={detail.name}
            kind={assetPanel}
            notify={notify}
            onClose={() => setAssetPanel(null)}
            onRequireAuth={() => {
              setAssetPanel(null)
              onOpenAccount()
            }}
          />
        )}

        {discussionOpen && (
          <DiscussionPanel
            gameId={detail.id}
            gameName={detail.name}
            notify={notify}
            onClose={() => setDiscussionOpen(false)}
            onRequireAuth={() => {
              setDiscussionOpen(false)
              onOpenAccount()
            }}
          />
        )}
      </div>
    )
  }

  return (
    <div className="discover-page">
      <div className="gv-jump"><strong>发现游戏</strong><button onClick={()=>navigate('商店')}>本周限免与折扣 ↗</button><button onClick={()=>navigate('社区')}>新游与资讯 ↗</button></div>
      <header className="discover-header">
        <div>
          <h1>发现游戏</h1>
          <p>每天为你精选几款值得一玩的游戏。</p>
        </div>
      </header>

      {hero && (
        <section className="discover-hero">
          <img
            className="discover-hero-image"
            src={heroFor(hero)}
            alt=""
            draggable={false}
          />
          <div className="discover-hero-shade" />
          <div className="discover-hero-inner">
            <div className="discover-hero-kicker">本日精选</div>
            <h2>{hero.name}</h2>
            <div className="discover-hero-tags">
              {hero.genres.map((item) => (
                <span key={item}>{item}</span>
              ))}
            </div>
            <p>{hero.summary}</p>
            <div className="discover-hero-meta">
              <strong>{ratingFor(hero) ?? '—'}</strong>
              <span>评分</span>
              <i />
              <span>发行时间</span>
              <span>{fullDate(hero.releaseDate)}</span>
            </div>
            <div className="discover-hero-actions">
              <button className="discover-primary" onClick={() => setDetail(hero)}>
                查看详情
              </button>
              <button
                className={`discover-secondary ${wishlist.has(hero.id) ? 'active' : ''}`}
                onClick={() => toggleWishlist(hero)}
              >
                <HeartIcon size={14} filled={wishlist.has(hero.id)} />
                <span>{wishlist.has(hero.id) ? '已收藏' : '收藏'}</span>
              </button>
            </div>
          </div>

          <div className="discover-hero-controls">
            <button aria-label="上一个" onClick={() => switchHero(-1)}>
              <ChevronLeftIcon size={14} />
            </button>
            <div className="discover-hero-dots">
              {featured.map((game, index) => (
                <button
                  key={game.id}
                  aria-label={`切换到 ${game.name}`}
                  className={index === heroIndex ? 'active' : ''}
                  onClick={() => setHeroIndex(index)}
                />
              ))}
            </div>
            <button aria-label="下一个" onClick={() => switchHero(1)}>
              <ChevronRightIcon size={14} />
            </button>
          </div>
        </section>
      )}

      <div className="discover-toolbar">
        <div className="discover-tabs">
          {discoverGenres.map((item) => (
            <button
              key={item}
              className={genre === item ? 'active' : ''}
              onClick={() => setGenre(item)}
            >
              {item}
            </button>
          ))}
        </div>
        <div className="discover-toolbar-right">
          <select
            className="discover-sort discover-year"
            value={yearFilter}
            onChange={(event) => setYearFilter(event.target.value)}
            aria-label="发行年份"
          >
            <option value="全部">全部年份</option>
            {['2026', '2025', '2024', '2023', '2022', '2021', '2020'].map((item) => (
              <option key={item} value={item}>
                {item} 年
              </option>
            ))}
          </select>
          <span>{remoteTotal || games.length} 款游戏</span>
          <select
            className="discover-sort"
            value={sort}
            onChange={(event) => setSort(event.target.value as SortKey)}
          >
            {SORTS.map((option) => (
              <option key={option.key} value={option.key}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {games.length > 0 ? (
        <div className="discover-grid">
          {games.map((game) => (
            <article
              key={game.id}
              className="discover-card"
              onClick={() => setDetail(game)}
            >
              <div className="discover-cover">
                <span className="discover-cover-fallback">{game.name.slice(0, 1)}</span>
                <img
                  src={coverFor(game)}
                  alt={game.name}
                  loading="lazy"
                  onError={(event) => {
                    event.currentTarget.style.display = 'none'
                  }}
                />
                <span className="discover-rating">{ratingFor(game) ?? '—'}</span>
                <button
                  className={`discover-wish ${wishlist.has(game.id) ? 'active' : ''}`}
                  aria-label={wishlist.has(game.id) ? '取消收藏' : '收藏'}
                  onClick={(event) => {
                    event.stopPropagation()
                    toggleWishlist(game)
                  }}
                >
                  <HeartIcon size={13} filled={wishlist.has(game.id)} />
                </button>
              </div>
              <div className="discover-card-name">{game.name}</div>
              <div className="discover-card-meta">
                <span>{year(game.releaseDate)}</span>
                <span>{game.genres.slice(0, 2).join(' · ')}</span>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="discover-empty">
          <span>没有找到符合条件的游戏</span>
          <button onClick={() => { setGenre('全部'); onOpenLibrary() }}>去游戏库看看</button>
        </div>
      )}

      {remoteHasMore && (
        <div className="discover-load-more">
          <button onClick={() => void loadMoreGames()}>
            加载更多 · 已显示 {games.length} / {remoteTotal}
          </button>
        </div>
      )}

    </div>
  )
}
