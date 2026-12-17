import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Sidebar } from './components/Sidebar'
import { Topbar } from './components/Topbar'
import { HomePage } from './components/HomePage'
import { DiscoverPage } from './components/DiscoverPage'
import { SettingsPage } from './components/SettingsPage'
import { DownloadsPage } from './components/DownloadsPage'
import { LibraryPage } from './components/LibraryPage'
import { SearchPage } from './components/SearchPage'
import { RepairDialog } from './components/RepairDialog'
import { Toast } from './components/Toast'
import { useUpdater } from './components/UpdateSettings'
import { games, type Game } from './data/games'
import { discoverCover, discoverGames } from './data/discover'
import { sourceRating } from './data/source'
import type { LibraryGamePayload } from './global'
import type { DownloadSettings, DownloadSnapshot, DownloadTask } from './types'

const PlayerProfile = lazy(()=>import('./components/PlayerProfile'))
const PlayerHub = lazy(()=>import('./components/PlayerHub'))

function formatSpeedLimit(bytesPerSecond: number): string {
  return `${Math.round(bytesPerSecond / 1024 / 1024)} MB/s`
}

function formatLastLaunch(timestamp: number): string {
  if (!timestamp) return '从未运行'
  const date = new Date(timestamp)
  const now = new Date()
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  if (sameDay) {
    return `今天 ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
  }
  return `${date.getMonth() + 1}月${date.getDate()}日`
}

function toLibraryGame(item: LibraryGamePayload): Game {
  const hours = Math.round((item.playtimeSeconds / 3600) * 10) / 10
  const lastPlayed = formatLastLaunch(item.lastLaunchedAt)
  const legacySlugs: Record<string, string> = {
    '5793609208': 'elden-ring',
    '5743311900': 'cyberpunk-2077',
  }
  return {
    id: item.id,
    gameId: item.gameId,
    steam: item.source==='steam',
    modLauncher: !!item.modLauncher,
    igdbSlug: legacySlugs[item.gameId],
    name: item.name,
    title: item.title || item.name,
    tags: item.tags.length ? item.tags : ['本地游戏'],
    image: item.image || games.find(g=>g.name===item.name)?.image,
    cover: `linear-gradient(150deg, #251b12, #6f4b2a)`,
    initial: item.name.slice(0, 1),
    atmosphere: item.atmosphere || games.find(g=>g.name===item.name)?.atmosphere || item.image || undefined,
    meta: item.installed ? `最近游玩：${lastPlayed}` : '未安装',
    installed: item.installed,
    playtime: hours,
    lastPlayed,
    lastLaunchedAt: item.lastLaunchedAt,
    description: item.description,
    sub: item.sub,
    cloudSave: item.cloudSave,
    modifier: item.modifier,
    playtimeSeconds: item.playtimeSeconds,
  }
}

export default function App() {
  const update = useUpdater()
  const [page, setPage] = useState(() => {
    if (window.location.hash === '#library') return '游戏库'
    if (window.location.hash === '#settings') return '设置'
    if (window.location.hash === '#discover') return '发现'
    if (window.location.hash === '#downloads') return '下载'
    return '首页'
  })
  const [query, setQuery] = useState('')
  const [discoverInitialId, setDiscoverInitialId] = useState<string | undefined>()
  const [openAccountRequest, setOpenAccountRequest] = useState(0)
  const [repairTarget, setRepairTarget] = useState<Game | null>(null)
  const [heroGame, setHeroGame] = useState<(typeof games)[number] | null>(games[0])
  const [libraryGames, setLibraryGames] = useState<Game[]>([])
  const [librarySelectedId, setLibrarySelectedId] = useState('')
  const workspaceRef = useRef<HTMLDivElement>(null)
  const [toast, setToast] = useState('')
  const toastTimer = useRef<number | undefined>(undefined)


  const [tasks, setTasks] = useState<DownloadTask[]>([])
  const [engineError, setEngineError] = useState<string | null>(null)
  const [downloadDir, setDownloadDir] = useState('')
  const [settings, setSettings] = useState<DownloadSettings>({
    speedLimit: 0,
    maxConcurrent: 5,
    autoInstall: false,
  })

  const notify = (message: string) => {
    setToast(message)
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(''), 2200)
  }

  const applySnapshot = (snapshot: DownloadSnapshot) => {
    setTasks(snapshot.tasks)
    setEngineError(snapshot.engineError)
    setDownloadDir(snapshot.downloadDir)
    if (snapshot.settings) setSettings(snapshot.settings)
  }

  useEffect(() => {
    let mounted = true
    window.api.download
      .list()
      .then((snapshot) => {
        if (mounted) applySnapshot(snapshot)
      })
      .catch((error: Error) => {
        if (mounted) setEngineError(error.message)
      })

    const unsubscribe = window.api.download.onProgress((snapshot) => {
      applySnapshot(snapshot)
    })

    return () => {
      mounted = false
      unsubscribe()
    }
  }, [])

  useEffect(() => {
    let mounted = true
    const applyLibrary = (items: LibraryGamePayload[]) => {
      if (!mounted) return
      const mapped = items
        .map(toLibraryGame)
        .sort(
          (a, b) =>
            Number(b.installed) - Number(a.installed) ||
            (b.lastLaunchedAt ?? 0) - (a.lastLaunchedAt ?? 0),
        )
      setLibraryGames(mapped)
      setLibrarySelectedId((current) =>
        mapped.some((game) => game.id === current) ? current : mapped[0]?.id ?? '',
      )
      setHeroGame((current) => {
        const stillThere = current && mapped.find((game) => game.id === current.id)
        return stillThere ?? mapped.find((game) => game.installed) ?? mapped[0] ?? current
      })
    }

    window.api.library
      .list()
      .then(applyLibrary)
      .catch((error: Error) => notify(`游戏库读取失败：${error.message}`))

    const unsubscribe = window.api.library.onUpdate(applyLibrary)
    return () => {
      mounted = false
      unsubscribe()
    }
  }, [])

  useEffect(() => {
    workspaceRef.current?.scrollTo({ top: 0, behavior: 'auto' })
  }, [page])

  useEffect(() => {
    if (window.location.hash === '#downloads') setPage('下载')
    if (window.location.hash === '#library') setPage('游戏库')
    if (window.location.hash === '#settings') setPage('设置')
    if (window.location.hash === '#discover') setPage('发现')
  }, [])

  const libraryTotalHours = useMemo(
    () => Math.round(libraryGames.reduce((sum, game) => sum + (game.playtimeSeconds || 0), 0) / 360) / 10,
    [libraryGames],
  )
  const installedCount = libraryGames.filter((game) => game.installed).length
  const recommendations = useMemo<Game[]>(() => {
    const normalize = (name: string) => name.replace(/\s+/g, '').toLowerCase()
    const owned = new Set(
      libraryGames.flatMap((item) => [normalize(item.name), normalize(item.title)]),
    )

    const installed = libraryGames.filter((item) => item.installed)
    const recent = [...libraryGames]
      .filter((item) => item.lastLaunchedAt)
      .sort((a, b) => (b.lastLaunchedAt ?? 0) - (a.lastLaunchedAt ?? 0))
      .slice(0, 3)
    const sources = [...recent, ...installed]
      .filter((item, index, all) => all.findIndex((x) => x.id === item.id) === index)
      .slice(0, 4)

    const genreWeight = new Map<string, number>()
    const genreSource = new Map<string, string>()
    for (const [index, source] of sources.entries()) {
      const weight = Math.max(1, 4 - index)
      const matched = discoverGames.find(
        (game) =>
          normalize(game.name) === normalize(source.name) ||
          normalize(game.name) === normalize(source.title),
      )
      const genres = matched?.genres ?? source.tags
      for (const genre of genres) {
        if (!genre || genre === '本地游戏') continue
        genreWeight.set(genre, (genreWeight.get(genre) ?? 0) + weight)
        if (!genreSource.has(genre)) genreSource.set(genre, source.name)
      }
    }

    const scored = discoverGames
      .filter(
        (game) =>
          !owned.has(normalize(game.name)) &&
          !libraryGames.some(
            (item) =>
              item.igdbSlug === game.id ||
              normalize(item.name) === normalize(game.name),
          ),
      )
      .map((game) => {
        let affinity = 0
        let strongestGenre = ''
        let strongestWeight = 0
        for (const genre of game.genres) {
          const weight = genreWeight.get(genre) ?? 0
          affinity += weight
          if (weight > strongestWeight) {
            strongestWeight = weight
            strongestGenre = genre
          }
        }
        const rating = sourceRating(game.id) ?? 60
        const year = Number(game.releaseDate.slice(0, 4)) || 0
        const score = affinity * 24 + rating * 0.65 + year * 0.35
        const reason =
          strongestGenre && genreSource.has(strongestGenre)
            ? `根据你玩过的《${genreSource.get(strongestGenre)}》推荐`
            : '高分热门推荐'
        return { game, score, reason }
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 4)

    return scored.map(({ game, reason }) => ({
      id: game.id,
      name: game.name,
      title: game.name,
      tags: game.genres,
      image: discoverCover(game.coverId),
      initial: game.name.slice(0, 1),
      meta: `${game.releaseDate.slice(0, 4)} · ${sourceRating(game.id) ?? '—'} 评分`,
      installed: false,
      playtime: 0,
      lastPlayed: '',
      description: game.summary,
      sub: game.platforms.join(' / '),
      recommendReason: reason,
    }))
  }, [libraryGames])

  const activeDownloads = tasks.filter(
    (task) => task.status === 'downloading' || task.status === 'queued',
  ).length

  const addDownload = async (url: string): Promise<boolean> => {
    try {
      await window.api.download.add(url)
      const snapshot = await window.api.download.list()
      applySnapshot(snapshot)
      notify('已加入下载任务')
      return true
    } catch (error) {
      notify(error instanceof Error ? error.message : String(error))
      return false
    }
  }

  const pauseTask = async (id: string) => {
    try {
      await window.api.download.pause(id)
    } catch (error) {
      notify(error instanceof Error ? error.message : String(error))
    }
  }

  const resumeTask = async (id: string) => {
    try {
      await window.api.download.resume(id)
    } catch (error) {
      notify(error instanceof Error ? error.message : String(error))
    }
  }

  const removeTask = async (id: string) => {
    try {
      await window.api.download.remove(id)
      notify('已移除下载任务')
    } catch (error) {
      notify(error instanceof Error ? error.message : String(error))
    }
  }

  const launchLibraryGame = async (game: Game) => {
    try {
      await window.api.library.launch(game.id)
      notify(game.steam?'已交给 Steam 启动，时长以 Steam 为准':`已启动 ${game.name}，开始记录本次游戏时长`)
      const items = await window.api.library.list()
      setLibraryGames(items.map(toLibraryGame))
    } catch (error) {
      notify(error instanceof Error ? error.message : String(error))
    }
  }

  const changeSpeedLimit = async (bytesPerSecond: number) => {
    try {
      await window.api.download.setSpeedLimit(bytesPerSecond)
      notify(bytesPerSecond === 0 ? '已取消限速' : `已限速 ${formatSpeedLimit(bytesPerSecond)}`)
    } catch (error) {
      notify(error instanceof Error ? error.message : String(error))
    }
  }

  const changeConcurrency = async (count: number) => {
    try {
      await window.api.download.setMaxConcurrent(count)
      notify(`同时下载任务数：${count}`)
    } catch (error) {
      notify(error instanceof Error ? error.message : String(error))
    }
  }

  const changeTaskLimit = async (id: string, bytesPerSecond: number) => {
    try {
      await window.api.download.setTaskLimit(id, bytesPerSecond)
      notify(
        bytesPerSecond === 0
          ? '本任务已改回跟随全局限速'
          : `本任务限速 ${formatSpeedLimit(bytesPerSecond)}`,
      )
    } catch (error) {
      notify(error instanceof Error ? error.message : String(error))
    }
  }

  const changeAutoInstall = async (enabled: boolean) => {
    try {
      await window.api.download.setAutoInstall(enabled)
      notify(enabled ? '下载完成后自动安装/解压' : '已关闭自动安装')
    } catch (error) {
      notify(error instanceof Error ? error.message : String(error))
    }
  }

  const installTask = async (id: string) => {
    try {
      await window.api.download.install(id)
    } catch (error) {
      notify(error instanceof Error ? error.message : String(error))
    }
  }

  const handleSearch = (value: string) => {
    setQuery(value)
    if (value.trim()) setPage('搜索')
  }

  const openDiscoverGame = (gameId: string) => {
    setDiscoverInitialId(gameId)
    setPage('发现')
  }

  const openLibraryGame = (game: Game) => {
    setLibrarySelectedId(game.id)
    setHeroGame(game)
    setPage('游戏库')
  }

  const repairGame = (game: Game) => {
    setRepairTarget(game)
  }

  const openGameDirectory = async (game: Game) => {
    try {
      await window.api.library.openDirectory(game.id)
      notify(`已打开《${game.name}》游戏目录`)
    } catch (error) {
      notify(error instanceof Error ? error.message : String(error))
    }
  }

  const uninstallGame = async (game: Game) => {
    if (!window.confirm(game.steam?'只从 GameVault 移除，保留 Steam 安装文件？':`确定卸载《${game.name}》吗？\n\n如有卸载程序会启动它；没有则只从游戏库移除。`)) {
      return
    }
    try {
      const result = await window.api.library.uninstall(game.id)
      notify(result.message)
    } catch (error) {
      notify(error instanceof Error ? error.message : String(error))
    }
  }

  const addGame = async () => {
    try {
      const added = await window.api.library.add()
      if (!added) return
      const game = toLibraryGame(added)
      setLibraryGames((current) =>
        (current.some((item) => item.id === game.id) ? current : [game, ...current]).sort(
          (a, b) =>
            Number(b.installed) - Number(a.installed) ||
            (b.lastLaunchedAt ?? 0) - (a.lastLaunchedAt ?? 0),
        ),
      )
      setLibrarySelectedId(game.id)
      setHeroGame(game)
      notify(`已添加《${game.name}》`)
    } catch (error) {
      notify(error instanceof Error ? error.message : String(error))
    }
  }

  const navigate = (next: string) => {
    if (next === '导入 Steam') {
      void window.api.library.steam().then(count=>{
        if(count!==null){ setPage('游戏库');notify(count?'检测到 '+count+' 款 Steam 游戏':'未找到游戏，请选择 Steam 或 SteamLibrary 目录') }
      }).catch(e=>notify(String(e)))
      return
    }
    if (['个人中心','MOD 中心','我的分享','商店','社区','存档与时长'].includes(next)) {setPage(next);return}
    if (next === '发现') setDiscoverInitialId(undefined)
    if (
      next === '首页' ||
      next === '游戏库' ||
      next === '设置' ||
      next === '发现' ||
      next === '下载'
    ) {
      setPage(next)
      return
    }
    notify(`「${next}」页面开发中`)
  }

  return (
    <>
      <div className="app">
        <Sidebar
          page={page}
          onNavigate={navigate}
          gameCount={installedCount}
        />

        <main className="main">
          <Topbar navigate={navigate} tasks={tasks} profileActive={['个人中心','我的分享'].includes(page)}
            update={update}
            onUpdate={() => {
              navigate('设置')
              workspaceRef.current?.scrollTo({ top: 0 })
            }}
            search={query}
            onSearch={handleSearch}
            onDownload={() => setPage('下载')}
            activeDownloads={activeDownloads}
            notify={notify}
            downloadActive={page === '下载'}
            openAccountRequest={openAccountRequest}
          />

          <div
            key={page}
            ref={workspaceRef}
            className={`workspace ${
              page === '游戏库'
                ? 'library-workspace'
                : page === '设置'
                  ? 'settings-workspace'
                  : page === '搜索'
                    ? 'search-workspace'
                    : page === '发现'
                    ? 'discover-workspace'
                    : page === '下载'
                      ? 'downloads-workspace'
                      : 'home-workspace'
            }`}
          >
            {['个人中心','MOD 中心','我的分享'].includes(page) ? (
              <Suspense fallback={<div>正在打开…</div>}>
                <PlayerProfile page={page} games={libraryGames} tasks={tasks} navigate={navigate} notify={notify}
                  login={()=>setOpenAccountRequest(v=>v+1)} library={openLibraryGame} discover={openDiscoverGame}/>
              </Suspense>
            ) : ['商店','社区','存档与时长'].includes(page) ? (
              <Suspense fallback={<div>正在打开…</div>}><PlayerHub page={page} games={libraryGames} navigate={navigate} notify={notify} login={()=>setOpenAccountRequest(v=>v+1)}/></Suspense>
            ) : page === '首页' && !installedCount ? (
              <div className="gv-welcome"><small>GAMEVAULT　 /　 开始使用</small><h1>把你的游戏放在一起</h1>
              <p>从 Steam 导入本机已安装的游戏，或选择一款游戏的启动程序。</p>
              <button onClick={()=>navigate('导入 Steam')}>导入 Steam 游戏</button> <button onClick={()=>void addGame()}>添加本地游戏</button> <button onClick={()=>navigate('商店')}>看看本周限免</button></div>
            ) : page === '首页' ? (
              <HomePage
                games={libraryGames.length ? libraryGames : games}
                recommendations={recommendations}
                selectedGame={heroGame}
                onSelectGame={(game) => {
                  if (!game.installed) {
                    notify(`「${game.name}」尚未安装，请到游戏库安装`)
                    return
                  }
                  setHeroGame(game)
                }}
                onPlayGame={(game) => {
                  if (game.gameId) void launchLibraryGame(game)
                  else notify(`正在启动 ${game.name}…（演示）`)
                }}
                onOpenLibrary={() => {
                  setQuery('')
                  setPage('游戏库')
                }}
                onOpenLibraryGame={openLibraryGame}
                onOpenDiscover={() => {
                  setQuery('')
                  setDiscoverInitialId(undefined)
                  setPage('发现')
                }}
                onOpenGame={openDiscoverGame}
                query={query}
                totalHours={libraryGames.length ? libraryTotalHours : 0}
                installedCount={
                  libraryGames.length ? installedCount : games.filter((game) => game.installed).length
                }
              />
            ) : page === '游戏库' ? (
              <LibraryPage importSteam={()=>navigate('导入 Steam')}
                notify={notify}
                onOpenAccount={() => setOpenAccountRequest((value) => value + 1)}
                games={libraryGames.filter((game) => game.installed)}
                selectedId={librarySelectedId}
                onSelect={(game) => {
                  setLibrarySelectedId(game.id)
                  setHeroGame(game)
                }}
                onPlay={(game) => void launchLibraryGame(game)}
                onInstall={(game) => {
                  setPage('下载')
                  notify(`请为「${game.name}」添加安装包下载链接`)
                }}
                onMore={(game) => notify(`「${game.name}」更多操作：属性 · 文件位置 · 卸载`)}
                onAddGame={() => void addGame()}
                onRepair={repairGame}
                onOpenDirectory={(game) => void openGameDirectory(game)}
                onUninstall={(game) => void uninstallGame(game)}
              />
            ) : page === '发现' ? (
              <DiscoverPage navigate={navigate}
                query={query}
                notify={notify}
                onOpenLibrary={() => setPage('游戏库')}
                onOpenAccount={() => setOpenAccountRequest((value) => value + 1)}
                initialGameId={discoverInitialId}
              />
            ) : page === '下载' ? (
              <DownloadsPage
                tasks={tasks}
                engineError={engineError}
                downloadDir={downloadDir}
                settings={settings}
                onSpeedLimit={(value) => void changeSpeedLimit(value)}
                onConcurrency={(value) => void changeConcurrency(value)}
                onAutoInstall={(enabled) => void changeAutoInstall(enabled)}
                onTaskLimit={(id, value) => void changeTaskLimit(id, value)}
                onInstall={(id) => void installTask(id)}
                onAdd={addDownload}
                onPause={(id) => void pauseTask(id)}
                onResume={(id) => void resumeTask(id)}
                onRemove={(id) => void removeTask(id)}
                onReveal={(id) => void window.api.download.reveal(id)}
                onOpenDir={() => void window.api.download.openDir()}
              />
            ) : page === '搜索' ? (
              <SearchPage
                query={query}
                libraryGames={libraryGames}
                onPlayGame={(game) => {
                  if (game.installed) void launchLibraryGame(game)
                  else notify(`「${game.name}」尚未安装`)
                }}
                onOpenGame={openDiscoverGame}
              />
            ) : (
              <SettingsPage notify={notify} updater={update} />
            )}
          </div>
        </main>
      </div>

      <Toast message={toast} />
      {repairTarget && (
        <RepairDialog
          game={repairTarget}
          onClose={() => setRepairTarget(null)}
          notify={notify}
        />
      )}
    </>
  )
}
