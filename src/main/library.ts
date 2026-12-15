import { shell } from 'electron'
import { EventEmitter } from 'node:events'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, dirname, extname, join, resolve } from 'node:path'
import { createHash } from 'node:crypto'
import { spawn, type ChildProcess } from 'node:child_process'
import {
  checkEnvironment,
  installMissingEnvironment,
  type EnvironmentInstallResult,
  type EnvironmentReport,
} from './environment'

export interface LibraryGame {
  id: string
  gameId: string
  name: string
  title: string
  tags: string[]
  description: string
  sub: string
  cover: string
  image: string
  atmosphere: string
  installed: boolean
  executable: string
  installDir: string
  playtimeSeconds: number
  lastLaunchedAt: number
  cloudSave: string
  modifier: string
  modLauncher?: string
  source: 'legacy' | 'scan' | 'manual' | 'steam'
}

interface StoredLibrary {
  games: LibraryGame[]
}

const DEFAULT_GAMES_DIR = 'F:\\tvgames'

/** Reads the local game library from the legacy client database / install manifests. */
export class GameLibrary extends EventEmitter {
  private readonly storePath: string
  private games: LibraryGame[] = []
  private running = new Map<string, ChildProcess>()

  constructor(private readonly userDataDir: string) {
    super()
    this.storePath = join(userDataDir, 'library.json')
  }

  async init(): Promise<void> {
    mkdirSync(this.userDataDir, { recursive: true })
    this.load()
    await this.refresh()
  }

  list(): LibraryGame[] {
    return [...this.games].sort((a, b) => {
      if (a.installed !== b.installed) return Number(b.installed) - Number(a.installed)
      return b.lastLaunchedAt - a.lastLaunchedAt
    })
  }

  async refresh(): Promise<void> {
    this.importLegacyDb()
    this.scanInstallManifests()
    this.save()
    this.emit('update', this.list())
  }

  async addManual(executablePath: string): Promise<LibraryGame> {
    const executable = resolve(executablePath)
    if (!existsSync(executable)) throw new Error('选择的游戏程序不存在')
    if (extname(executable).toLowerCase() !== '.exe') {
      throw new Error('请选择 .exe 游戏程序')
    }

    const existing = this.games.find(
      (item) => item.executable.toLowerCase() === executable.toLowerCase(),
    )
    if (existing) {
      existing.installed = true
      this.save()
      this.emit('update', this.list())
      return existing
    }

    const id = `manual-${createHash('sha1').update(executable.toLowerCase()).digest('hex').slice(0, 12)}`
    const name = basename(executable, extname(executable)).trim() || '未命名游戏'
    const game: LibraryGame = {
      id,
      gameId: id,
      name,
      title: name,
      tags: ['本地游戏'],
      description: '手动添加的本地游戏。',
      sub: '点击启动游戏',
      cover: '',
      image: '',
      atmosphere: '',
      installed: true,
      executable,
      installDir: dirname(executable),
      playtimeSeconds: 0,
      lastLaunchedAt: 0,
      cloudSave: '未启用',
      modifier: '未启用',
      source: 'manual',
    }
    this.upsert(game)
    this.save()
    this.emit('update', this.list())
    return game
  }

  async repair(id: string): Promise<{ ok: boolean; message: string }> {
    const game = this.games.find((item) => item.gameId === id)
    if (!game) throw new Error('游戏记录不存在')
    if (!game.executable || !existsSync(game.executable)) {
      throw new Error('启动程序不存在，请重新添加游戏')
    }
    if (game.installDir && !existsSync(game.installDir)) {
      throw new Error('安装目录不存在，请重新添加游戏')
    }
    return {
      ok: true,
      message: '启动程序和安装目录正常，未发现可修复的启动文件问题',
    }
  }

  getInstallDir(id: string): string {
    const game = this.games.find((item) => item.gameId === id)
    if (!game || !game.installDir) throw new Error('游戏目录不存在')
    if (!existsSync(game.installDir)) throw new Error('游戏目录不存在或已被移动')
    return game.installDir
  }

  environment(id: string): EnvironmentReport {
    const game = this.games.find((item) => item.gameId === id)
    if (!game) throw new Error('游戏记录不存在')
    return checkEnvironment(game.installDir)
  }

  async installEnvironment(id: string): Promise<EnvironmentInstallResult> {
    const game = this.games.find((item) => item.gameId === id)
    if (!game) throw new Error('游戏记录不存在')
    return installMissingEnvironment(checkEnvironment(game.installDir))
  }

  async uninstall(id: string): Promise<{ removed: boolean; message: string }> {
    const game = this.games.find((item) => item.gameId === id)
    if (!game) throw new Error('游戏记录不存在')

    if(game.source==='steam') {
      this.markUninstalled(game)
      return {removed:true,message:'已从 GameVault 移除，Steam 游戏文件已保留'}
    }
    const uninstaller = this.findUninstaller(game.installDir)
    if (uninstaller) {
      const child = spawn(uninstaller, [], {
        cwd: game.installDir || dirname(uninstaller),
        stdio: 'ignore',
        windowsHide: false,
        detached: true,
      })
      child.unref()
      this.markUninstalled(game)
      return { removed: true, message: '已启动游戏卸载程序，游戏记录保留在账户中' }
    }

    this.markUninstalled(game)
    return {
      removed: true,
      message: '未找到卸载程序，已从游戏库移除，记录保留在账户中（本地文件未删除）',
    }
  }

  private findUninstaller(installDir: string): string | null {
    if (!installDir || !existsSync(installDir)) return null
    const names = new Set([
      'unins000.exe',
      'unins001.exe',
      'uninstall.exe',
      'uninst.exe',
      'unins.exe',
    ])
    try {
      const { readdirSync } = require('node:fs') as typeof import('node:fs')
      for (const entry of readdirSync(installDir)) {
        if (names.has(entry.toLowerCase())) return join(installDir, entry)
      }
    } catch {
      return null
    }
    return null
  }

  private markUninstalled(game: LibraryGame): void {
    game.installed = false
    game.sub = '已卸载 · 记录保留在账户中'
    this.save()
    this.emit('update', this.list())
  }

  importSteam(items:{id:string;name:string;installDir:string}[]){
    for(const {id,name,installDir} of items){
      const appId=id.slice(6)
      this.upsert({id,gameId:id,name,title:name,tags:['Steam'],description:'Steam 本地游戏',sub:'通过 Steam 启动',
        cover:'',image:'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/'+appId+'/header.jpg',
        atmosphere:'',installed:true,executable:'',installDir,playtimeSeconds:0,lastLaunchedAt:0,
        cloudSave:'查看 Steam',modifier:'未启用',source:'steam'})
    }
    this.save()
    this.emit('update',this.list())
  }

  setModLauncher(id:string,path:string){
    const game=this.games.find(item=>item.gameId===id)
    if(!game || (path && (!existsSync(path)||extname(path).toLowerCase()!=='.exe')))throw Error('找不到启动项')
    game.modLauncher=path
    this.save()
    this.emit('update',this.list())
  }

  async launch(id: string,mod=false): Promise<void> {
    const game = this.games.find((item) => item.gameId === id)
    if(!mod && game?.installed && game.source==='steam' && /^steam-\d+$/.test(id)){
      await shell.openExternal('steam://rungameid/'+id.slice(6))
      game.lastLaunchedAt=Date.now()
      this.save()
      this.emit('update',this.list())
      return
    }
    const executable=mod?game?.modLauncher:game?.executable
    if (!game || !game.installed || !executable || !existsSync(executable)) {
      throw new Error('游戏未安装或启动文件不存在')
    }
    if (this.running.has(id)) {
      throw new Error('游戏已经在运行')
    }

    const startedAt = Date.now()
    const child = spawn(executable, [], {
      // Many games resolve assets relative to the executable, not the install root.
      cwd: dirname(executable),
      stdio: 'ignore',
      windowsHide: false,
      detached: true,
    })

    await new Promise<void>((resolve, reject) => {
      child.once('spawn', resolve)
      child.once('error', reject)
    })

    this.running.set(id, child)
    game.lastLaunchedAt = startedAt
    this.save()
    this.emit('update', this.list())

    child.once('error', () => {
      this.running.delete(id)
    })
    child.once('exit', () => {
      this.running.delete(id)
      const record=this.games.find(g=>g.gameId===id) || game
      record.playtimeSeconds += Math.max(0, Math.round((Date.now() - startedAt) / 1000))
      record.lastLaunchedAt = Date.now()
      this.save()
      this.emit('update', this.list())
    })
  }

  private load(): void {
    if (!existsSync(this.storePath)) return
    try {
      const parsed = JSON.parse(readFileSync(this.storePath, 'utf8')) as StoredLibrary
      if (Array.isArray(parsed.games)) this.games = parsed.games
    } catch {
      this.games = []
    }
  }

  private save(): void {
    try {
      writeFileSync(this.storePath, JSON.stringify({ games: this.games }, null, 2), 'utf8')
    } catch {
      // Library persistence is best-effort.
    }
  }

  private upsert(game: LibraryGame): void {
    const index = this.games.findIndex((item) => item.gameId === game.gameId)
    if (index >= 0) {
      const old = this.games[index]
      this.games[index] = {
        ...old,
        ...game,
        // Our own playtime must survive a legacy refresh.
        playtimeSeconds: Math.max(old.playtimeSeconds, game.playtimeSeconds),
        lastLaunchedAt: Math.max(old.lastLaunchedAt, game.lastLaunchedAt),
      }
    } else {
      this.games.push(game)
    }
  }

  private importLegacyDb(): void {
    const appData = process.env.APPDATA
    if (!appData) return
    const dbPath = join(appData, 'xunlei-game-assistant', 'app-v2.db')
    if (!existsSync(dbPath)) return

    try {
      const { DatabaseSync } = require('node:sqlite') as typeof import('node:sqlite')
      const db = new DatabaseSync(dbPath, { readOnly: true })
      const rows = db
        .prepare(
          `select name, chinese_name, executable, game_id, install_dir, platform,
                  last_launched_at, head_img
           from games`,
        )
        .all() as Array<Record<string, unknown>>

      let playtimeRows: Array<Record<string, unknown>> = []
      try {
        playtimeRows = db
          .prepare(
            `select game_id, sum(duration_seconds) as total
             from playtime_segments group by game_id`,
          )
          .all() as Array<Record<string, unknown>>
      } catch {
        playtimeRows = []
      }
      db.close()

      const playtimeByGame = new Map(
        playtimeRows.map((row) => [String(row.game_id), Number(row.total) || 0]),
      )

      for (const row of rows) {
        const platform = Number(row.platform)
        if (platform < 0) continue

        const gameId = String(row.game_id ?? '')
        const name = String(row.chinese_name || row.name || gameId)
        const executable = String(row.executable ?? '')
        const installDir = String(row.install_dir ?? '')
        const installed = Boolean(executable && existsSync(executable))
        const cover = String(row.head_img ?? '')
        const lastLaunchedAt = Number(row.last_launched_at ?? 0) * 1000

        this.upsert({
          id: gameId,
          gameId,
          name,
          title: String(row.name ?? name).toUpperCase(),
          tags: ['本地游戏'],
          description: installed ? '本地游戏库中的已安装游戏。' : '该游戏尚未安装到本地。',
          sub: installed ? '点击启动游戏' : '安装后即可启动',
          cover,
          image: cover,
          atmosphere: cover,
          installed,
          executable,
          installDir,
          playtimeSeconds: playtimeByGame.get(gameId) ?? 0,
          lastLaunchedAt,
          cloudSave: '未启用',
          modifier: '未启用',
          source: 'legacy',
        })
      }
    } catch (error) {
      console.warn('[library] legacy import failed:', error)
    }
  }

  private scanInstallManifests(): void {
    const root = process.env.GAMEVAULT_GAMES_DIR ?? DEFAULT_GAMES_DIR
    if (!existsSync(root)) return

    const { readdirSync } = require('node:fs') as typeof import('node:fs')
    let entries: string[] = []
    try {
      entries = readdirSync(root, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
    } catch {
      return
    }

    for (const entry of entries) {
      const manifestPath = join(root, entry, '.xlasgame-install-manifest.json')
      if (!existsSync(manifestPath)) continue
      try {
        const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as Record<string, unknown>
        const gameId = String(manifest.gameID ?? entry)
        const executable = String(manifest.executable ?? manifest.game_executable ?? '')
        const installDir = String(manifest.install_dir ?? join(root, entry))
        const installed = Boolean(executable && existsSync(executable))
        const existing = this.games.find((game) => game.gameId === gameId)
        if (existing) {
          existing.installed = installed
          existing.executable = executable || existing.executable
          existing.installDir = installDir || existing.installDir
          continue
        }

        this.upsert({
          id: gameId,
          gameId,
          name: entry,
          title: entry.toUpperCase(),
          tags: ['本地游戏'],
          description: installed ? '本地游戏库中的已安装游戏。' : '该游戏尚未安装到本地。',
          sub: installed ? '点击启动游戏' : '安装后即可启动',
          cover: '',
          image: '',
          atmosphere: '',
          installed,
          executable,
          installDir,
          playtimeSeconds: 0,
          lastLaunchedAt: 0,
          cloudSave: '未启用',
          modifier: '未启用',
          source: 'scan',
        })
      } catch {
        // Ignore malformed manifests.
      }
    }
  }
}
