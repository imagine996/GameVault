import { useEffect, useRef, useState } from 'react'
import { ModEntry } from './ModEntry'
import type { Game } from '../data/games'
import heroArt from '../assets/01-hero.jpg'
import eventArt from '../assets/08-event-bg.jpg'
import { ArrowRightIcon, ChevronRightIcon, MoreIcon, PlusIcon } from './Icons'

interface LibraryPageProps {
  importSteam:()=>void
  notify: (message: string) => void
  onOpenAccount: () => void
  games: Game[]
  selectedId: string
  onSelect: (game: Game) => void
  onPlay: (game: Game) => void
  onInstall: (game: Game) => void
  onMore: (game: Game) => void
  onAddGame: () => void
  onRepair: (game: Game) => void
  onOpenDirectory: (game: Game) => void
  onUninstall: (game: Game) => void
}

export function LibraryPage({
  importSteam,
  notify, onOpenAccount,
  games,
  selectedId,
  onSelect,
  onPlay,
  onInstall,
  onMore,
  onAddGame,
  onRepair,
  onOpenDirectory,
  onUninstall,
}: LibraryPageProps) {
  const selected = games.find((game) => game.id === selectedId) ?? games[0]
  const [actionMenuOpen, setActionMenuOpen] = useState(false)
  const selectedRef = useRef<HTMLButtonElement | null>(null)

  const background =
    selected?.gameId === '5793609208'
      ? heroArt
      : selected?.gameId === '5743311900'
        ? eventArt
        : selected?.atmosphere ?? selected?.image ?? selected?.cover ?? ''
  const [currentBackground, setCurrentBackground] = useState(background)
  const [previousBackground, setPreviousBackground] = useState<string | null>(null)
  const currentBackgroundRef = useRef(background)

  useEffect(() => {
    if (!background || background === currentBackgroundRef.current) return
    const previous = currentBackgroundRef.current
    currentBackgroundRef.current = background
    setPreviousBackground(previous)
    setCurrentBackground(background)
    const timer = window.setTimeout(() => setPreviousBackground(null), 750)
    return () => window.clearTimeout(timer)
  }, [background])

  useEffect(() => {
    setActionMenuOpen(false)
  }, [selectedId])

  useEffect(() => {
    selectedRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
      inline: 'center',
    })
  }, [selectedId])

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if(document.querySelector('.mc-layer') || event.target instanceof HTMLInputElement)return
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      const index = games.findIndex((game) => game.id === selected?.id)
      if (index < 0) return
      const next =
        event.key === 'ArrowRight'
          ? games[Math.min(games.length - 1, index + 1)]
          : games[Math.max(0, index - 1)]
      if (next && next.id !== selected?.id) onSelect(next)
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [games, onSelect, selected])

  if (!selected) {
    return (
      <div className="library-view library-empty-view">
        <div className="library-vignette" />
        <div className="library-empty-state">
          <strong>本地游戏库为空</strong>
          <button className="library-mod-button" onClick={importSteam}>导入 Steam 游戏</button>
          <span>没有检测到已安装游戏，请先下载安装，或手动添加游戏程序。</span>
          <button className="library-empty-add ico-inline" onClick={onAddGame}>
            <PlusIcon size={14} />
            <span>添加游戏</span>
          </button>
        </div>
      </div>
    )
  }

  function mod(action:'choose'|'clear'|'launch'){
    setActionMenuOpen(false)
    void window.api.library.modLauncher(selected.id,action).catch(e=>notify(String(e)))
  }
  const installed = selected.installed
  const cloudSave = selected.cloudSave ?? (installed ? '未启用' : '—')
  const modifier = selected.modifier ?? '未启用'

  return (
    <div className="library-view">
      {previousBackground && (
        <div
          className="library-bg library-bg-previous"
          style={{ backgroundImage: `url(${previousBackground})` }}
        />
      )}
      <div
        className="library-bg library-bg-current"
        style={{ backgroundImage: `url(${currentBackground})` }}
      />
      <div className="library-vignette" />
      <div className="library-grain" />

      <section className="library-game-info" key={selected.id}>
        <div className="library-game-kicker">GAME LIBRARY</div>
        <h1>{selected.name}</h1>

        <div className="library-meta-row">
          <div className="library-meta-item">
            <span>{selected.steam?"平台":"本机时长"}</span>
            <strong>{selected.steam?"Steam":installed ? `${selected.playtime} 小时` : '—'}</strong>
          </div>
          <div className="library-meta-item">
            <span>最近运行</span>
            <strong>{installed ? selected.lastPlayed : '—'}</strong>
          </div>
          <div className="library-meta-item">
            <span>云存档</span>
            <strong>{cloudSave}</strong>
          </div>
          <div className="library-meta-item">
            <span>修改器</span>
            {installed && modifier !== '未启用' ? (
              <button className="library-link" onClick={() => onMore(selected)}>
                {modifier} <ChevronRightIcon size={13} />
              </button>
            ) : (
              <strong>{modifier}</strong>
            )}
          </div>
        </div>

        <div className="library-action-row">
          <button
            className="library-launch"
            onClick={() => {
              if (installed) onPlay(selected)
              else onInstall(selected)
            }}
          >
            {selected.steam?'Steam 启动':installed ? '启动游戏' : '安装游戏'}
            <span>
              <ArrowRightIcon size={17} />
            </span>
          </button>
          {selected.gameId && <ModEntry key={selected.gameId} gameId={selected.igdbSlug || selected.gameId} gameName={selected.name} art={background} notify={notify} onRequireAuth={onOpenAccount} />}
          {selected.modLauncher && <button className="library-mod-button" onClick={()=>mod('launch')}>启动 MOD</button>}
          <div className="library-more-wrap">
            <button
              className="library-more"
              onClick={() => setActionMenuOpen((value) => !value)}
              aria-expanded={actionMenuOpen}
              aria-label="更多操作"
            >
              <MoreIcon size={17} />
            </button>
            {actionMenuOpen && (
              <div className="library-more-menu">
                <button onClick={()=>mod('choose')}>{selected.modLauncher?'更换':'关联'} MOD 启动器</button>
                {selected.modLauncher && <button onClick={()=>mod('clear')}>取消关联</button>}
                <button onClick={importSteam}>导入 Steam</button>
                <button
                  onClick={() => {
                    setActionMenuOpen(false)
                    onOpenDirectory(selected)
                  }}
                >
                  游戏目录
                </button>
                <button
                  onClick={() => {
                    setActionMenuOpen(false)
                    if(selected.steam) window.open('https://help.steampowered.com/zh-cn/faqs/view/0C48-FCBD-DA71-93EB','_blank'); else onRepair(selected)
                  }}
                >
                  {selected.steam?'在 Steam 中验证文件':'修复游戏'}
                </button>
                <button
                  className="danger"
                  onClick={() => {
                    setActionMenuOpen(false)
                    onUninstall(selected)
                  }}
                >
                  {selected.steam?'移出游戏库':'卸载游戏'}
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="library-dock">
        <div className="library-dock-strip">
          {games.map((game) => {
            const active = game.id === selected.id
            return (
              <button
                key={game.id}
                ref={active ? selectedRef : null}
                className={`library-thumb ${active ? 'active' : ''}`}
                onClick={() => onSelect(game)}
              >
                <span className="library-thumb-cover">
                  {game.image ? (
                    <img src={game.image} alt={game.name} />
                  ) : (
                    <span className="library-thumb-fallback" style={{ background: game.cover }}>
                      {game.initial}
                    </span>
                  )}
                  {!game.installed && <span className="library-thumb-empty">无本地内容</span>}
                </span>
              </button>
            )
          })}

          <button className="library-thumb library-add-card" onClick={onAddGame}>
            <span className="library-thumb-add">
              <span className="library-add-plus">
                <PlusIcon size={20} strokeWidth={1.6} />
              </span>
              <span className="library-add-text">添加游戏</span>
            </span>
          </button>
        </div>
      </div>
    </div>
  )
}
