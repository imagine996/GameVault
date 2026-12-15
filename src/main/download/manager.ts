import { EventEmitter } from 'node:events'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { basename, extname, join, sep } from 'node:path'
import { randomUUID } from 'node:crypto'
import { spawn } from 'node:child_process'
import { shell } from 'electron'
import { Aria2Client } from './aria2'
import { normalizeLink, type NormalizedLink } from './thunder'
import { detectCloudShare } from './share'

export type DownloadStatus = 'queued' | 'downloading' | 'paused' | 'completed' | 'error'
export type InstallStatus = 'idle' | 'installing' | 'installed' | 'failed'

// Metadata normally arrives within a few seconds; 20s leaves room for slow trackers
// without making a dead magnet look like it is still parsing forever.
const MAGNET_METADATA_TIMEOUT_MS = 20_000

export interface DownloadTask {
  id: string
  gid: string
  name: string
  url: string
  protocol: NormalizedLink['protocol']
  status: DownloadStatus
  total: number
  downloaded: number
  speed: number
  /** Per-task limit in bytes/second; 0 follows the global limit. */
  speedLimit: number
  installStatus: InstallStatus
  installPath?: string
  installError?: string
  error?: string
  dir: string
  createdAt: number
  updatedAt: number
}

export interface DownloadSettings {
  /** Global speed limit in bytes/second; 0 means unlimited. */
  speedLimit: number
  /** Maximum number of concurrently active downloads. */
  maxConcurrent: number
  /** Install/extract completed downloads automatically. */
  autoInstall: boolean
}

export interface DownloadSnapshot {
  tasks: DownloadTask[]
  engineError: string | null
  downloadDir: string
  settings: DownloadSettings
}

interface PersistedTask extends DownloadTask {
  gid: string
}

export interface DownloadManagerOptions {
  binaryPath: string
  sevenZipPath: string
  downloadDir: string
  installDir: string
  userDataDir: string
  getAutoDeleteArchive?: () => boolean
}

/** Owns the aria2 sidecar, task persistence and unified progress events. */
export class DownloadManager extends EventEmitter {
  private readonly client: Aria2Client
  private readonly storePath: string
  private readonly settingsPath: string
  private settings: DownloadSettings = {
    speedLimit: 0,
    maxConcurrent: 5,
    autoInstall: false,
  }
  private tasks: DownloadTask[] = []
  private engineError: string | null = null
  private pollTimer: NodeJS.Timeout | null = null
  private saveTimer: NodeJS.Timeout | null = null
  private polling = false
  private stopped = false
  private lastSerialized = ''

  constructor(private readonly options: DownloadManagerOptions) {
    super()
    this.client = new Aria2Client({
      binaryPath: options.binaryPath,
      downloadDir: options.downloadDir,
    })
    this.storePath = join(options.userDataDir, 'download-tasks.json')
    this.settingsPath = join(options.userDataDir, 'download-settings.json')
  }

  async init(): Promise<void> {
    mkdirSync(this.options.downloadDir, { recursive: true })
    mkdirSync(this.options.userDataDir, { recursive: true })
    this.loadSettings()
    this.load()

    try {
      await this.client.start()
      this.engineError = null
      await this.applySettings()
      await this.reattach()
      this.syncPolling()
    } catch (error) {
      this.engineError = error instanceof Error ? error.message : String(error)
      this.emitSnapshot(true)
    }
  }

  getSnapshot(): DownloadSnapshot {
    return {
      tasks: [...this.tasks].sort((a, b) => b.createdAt - a.createdAt),
      engineError: this.engineError,
      downloadDir: this.options.downloadDir,
      settings: { ...this.settings },
    }
  }

  async add(rawLink: string): Promise<DownloadTask> {
    if (this.engineError) {
      throw new Error(`下载引擎不可用：${this.engineError}`)
    }

    const link = normalizeLink(rawLink)
    const share = detectCloudShare(link.url)
    if (share) {
      throw new Error(
        `${share.label}分享页不是文件直链，aria2 只会下载到分享网页（约 300KB）。请先转存到自己的网盘并复制文件直链，或使用网盘客户端下载。`,
      )
    }
    const gid = await this.client.addUri(link.url)
    const now = Date.now()
    const task: DownloadTask = {
      id: randomUUID(),
      gid,
      name: link.name,
      url: link.url,
      protocol: link.protocol,
      status: 'queued',
      total: 0,
      downloaded: 0,
      speed: 0,
      speedLimit: 0,
      installStatus: 'idle',
      dir: this.options.downloadDir,
      createdAt: now,
      updatedAt: now,
    }

    this.tasks.unshift(task)
    this.emitSnapshot(true)
    this.saveSoon()
    return task
  }

  async pause(id: string): Promise<void> {
    const task = this.find(id)
    if (!task || !task.gid) return
    await this.client.pause(task.gid)
    task.status = 'paused'
    task.speed = 0
    task.updatedAt = Date.now()
    this.emitSnapshot(true)
  }

  async resume(id: string): Promise<void> {
    const task = this.find(id)
    if (!task) return

    if (task.status === 'paused' && task.gid) {
      try {
        await this.client.unpause(task.gid)
        task.status = 'queued'
        task.updatedAt = Date.now()
        this.emitSnapshot(true)
        return
      } catch {
        // The aria2 process may have restarted; fall through and re-add.
      }
    }

    const gid = await this.client.addUri(task.url)
    task.gid = gid
    task.status = 'queued'
    task.error = undefined
    task.updatedAt = Date.now()
    if (task.speedLimit > 0) {
      await this.client.changeOption(gid, {
        'max-download-limit': String(task.speedLimit),
      })
    }
    this.emitSnapshot(true)
    this.saveSoon()
  }

  async remove(id: string): Promise<void> {
    const task = this.find(id)
    if (!task) return

    if (task.gid) {
      try {
        await this.client.remove(task.gid)
      } catch {
        // Already stopped/removed.
      }
      try {
        await this.client.removeResult(task.gid)
      } catch {
        // No result record.
      }
    }

    this.tasks = this.tasks.filter((item) => item.id !== id)
    this.emitSnapshot(true)
    this.saveNow()
  }

  getDownloadDir(): string {
    return this.options.downloadDir
  }

  async setSpeedLimit(bytesPerSecond: number): Promise<void> {
    const value = Math.max(0, Math.floor(bytesPerSecond))
    if (value > 0 && value < 64 * 1024) {
      throw new Error('限速不能低于 64 KB/s')
    }
    await this.client.changeGlobalOption({
      'max-overall-download-limit': String(value),
    })
    this.settings.speedLimit = value
    this.saveSettings()
    this.emitSnapshot(true)
  }

  async setMaxConcurrent(count: number): Promise<void> {
    const value = Math.max(1, Math.min(8, Math.floor(count)))
    await this.client.changeGlobalOption({
      'max-concurrent-downloads': String(value),
    })
    this.settings.maxConcurrent = value
    this.saveSettings()
    this.emitSnapshot(true)
  }

  async setTaskSpeedLimit(id: string, bytesPerSecond: number): Promise<void> {
    const value = Math.max(0, Math.floor(bytesPerSecond))
    if (value > 0 && value < 64 * 1024) {
      throw new Error('限速不能低于 64 KB/s')
    }
    const task = this.find(id)
    if (!task) return
    if (task.gid) {
      await this.client.changeOption(task.gid, {
        'max-download-limit': String(value),
      })
    }
    task.speedLimit = value
    task.updatedAt = Date.now()
    this.saveNow()
    this.emitSnapshot(true)
  }

  async setAutoInstall(enabled: boolean): Promise<void> {
    this.settings.autoInstall = Boolean(enabled)
    this.saveSettings()
    this.emitSnapshot(true)
  }

  async importLocalArchive(filePath: string): Promise<string> {
    if (!existsSync(filePath)) throw new Error('安装包不存在')
    const ext = extname(filePath).toLowerCase()
    if (ext !== '.zip' && ext !== '.7z') {
      throw new Error('本地导入只支持 .zip / .7z 压缩包')
    }
    const target = this.installTarget(basename(filePath))
    mkdirSync(target, { recursive: true })
    if (ext === '.zip') {
      await this.extractZip(filePath, target)
    } else {
      await this.extract7z(filePath, target)
    }
    return target
  }

  async install(id: string): Promise<void> {
    const task = this.find(id)
    if (!task || task.status !== 'completed') return
    if (task.installStatus === 'installing') return

    task.installStatus = 'installing'
    task.installError = undefined
    task.updatedAt = Date.now()
    this.emitSnapshot(true)
    this.saveNow()

    try {
      const file = join(task.dir, basename(task.name))
      if (!existsSync(file)) {
        throw new Error(`安装包不存在：${file}`)
      }

      const ext = extname(file).toLowerCase()
      const target = this.installTarget(task.name)
      mkdirSync(target, { recursive: true })

      if (ext === '.zip') {
        await this.extractZip(file, target)
        task.installPath = target
        task.installStatus = 'installed'
        if (this.options.getAutoDeleteArchive?.()) {
          try {
            rmSync(file, { force: true })
          } catch {
            // The archive may still be locked by the extractor.
          }
        }
      } else if (ext === '.7z') {
        await this.extract7z(file, target)
        task.installPath = target
        task.installStatus = 'installed'
        if (this.options.getAutoDeleteArchive?.()) {
          try {
            rmSync(file, { force: true })
          } catch {
            // The archive may still be locked by the extractor.
          }
        }
      } else if (ext === '.exe' || ext === '.msi') {
        const openError = await shell.openPath(file)
        if (openError) throw new Error(openError)
        task.installPath = file
        task.installStatus = 'installed'
      } else {
        throw new Error(`暂不支持自动安装 ${ext || '无扩展名'} 文件`)
      }
    } catch (error) {
      task.installStatus = 'failed'
      task.installError = error instanceof Error ? error.message : String(error)
    }

    task.updatedAt = Date.now()
    this.saveNow()
    this.emitSnapshot(true)
  }

  private installTarget(name: string): string {
    const raw = basename(name)
    const stem = raw.includes('.') ? raw.slice(0, raw.lastIndexOf('.')) : raw
    const safe = stem
      .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_')
      .replace(/[. ]+$/g, '')
      .slice(0, 120)
    const target = join(this.options.installDir, safe || 'download')
    const root = this.options.installDir.endsWith(sep)
      ? this.options.installDir
      : this.options.installDir + sep
    if (!target.startsWith(root)) {
      throw new Error('安装路径非法')
    }
    return target
  }

  private async extractZip(file: string, target: string): Promise<void> {
    try {
      await this.runProcess('tar', ['-xf', file, '-C', target])
    } catch {
      const quote = (value: string) => value.replace(/'/g, "''")
      await this.runProcess('powershell.exe', [
        '-NoProfile',
        '-NonInteractive',
        '-Command',
        `Expand-Archive -LiteralPath '${quote(file)}' -DestinationPath '${quote(target)}' -Force`,
      ])
    }
  }

  private async extract7z(file: string, target: string): Promise<void> {
    if (!existsSync(this.options.sevenZipPath)) {
      throw new Error('缺少 7zr.exe，无法解压 .7z 安装包')
    }
    await this.runProcess(this.options.sevenZipPath, ['x', '-y', `-o${target}`, file])
  }

  private runProcess(command: string, args: string[]): Promise<void> {
    return new Promise((resolve, reject) => {
      const child = spawn(command, args, {
        windowsHide: true,
        stdio: 'ignore',
      })
      child.once('error', reject)
      child.once('exit', (code) => {
        if (code === 0) resolve()
        else reject(new Error(`${basename(command)} 退出码 ${code}`))
      })
    })
  }

  private async applySettings(): Promise<void> {
    await this.client.changeGlobalOption({
      'max-overall-download-limit': String(this.settings.speedLimit),
      'max-concurrent-downloads': String(this.settings.maxConcurrent),
    })
  }

  filePathFor(id: string): string | null {
    const task = this.find(id)
    if (!task) return null
    return join(task.dir, basename(task.name))
  }

  async shutdown(): Promise<void> {
    this.stopped = true
    if (this.pollTimer) clearInterval(this.pollTimer)
    if (this.saveTimer) clearTimeout(this.saveTimer)
    this.saveNow()
    await this.client.stop()
  }

  private find(id: string): DownloadTask | undefined {
    return this.tasks.find((task) => task.id === id)
  }

  private async reattach(): Promise<void> {
    const resumable = this.tasks.filter(
      (task) => task.status !== 'completed' && task.status !== 'error',
    )

    for (const task of resumable) {
      if (task.status === 'paused') continue
      try {
        task.gid = await this.client.addUri(task.url)
        task.status = 'queued'
        task.error = undefined
        task.updatedAt = Date.now()
        if (task.speedLimit > 0) {
          await this.client.changeOption(task.gid, {
            'max-download-limit': String(task.speedLimit),
          })
        }
      } catch (error) {
        task.status = 'error'
        task.error = error instanceof Error ? error.message : String(error)
      }
    }
    this.emitSnapshot(true)
  }

  private async poll(): Promise<void> {
    if (this.polling || this.engineError) return
    this.polling = true

    try {
      let changed = false
      for (const task of this.tasks) {
        if (!task.gid) continue
        if (task.status === 'completed' || task.status === 'error') continue

        try {
          const status = await this.client.tellStatus(task.gid)

          if (status.followedBy?.length) {
            task.gid = status.followedBy[0]
            if (task.speedLimit > 0) {
              void this.client.changeOption(task.gid, {
                'max-download-limit': String(task.speedLimit),
              })
            }
            changed = true
            continue
          }

          const nextStatus = this.mapStatus(status.status)
          const total = Number(status.totalLength) || 0
          const downloaded = Number(status.completedLength) || 0
          const speed = Number(status.downloadSpeed) || 0
          const nextName =
            status.bittorrent?.info?.name ||
            (status.files?.[0]?.path ? basename(status.files[0].path) : task.name)

          const waitingForMetadata =
            task.protocol === 'magnet' &&
            total === 0 &&
            nextStatus === 'downloading' &&
            Date.now() - task.updatedAt > MAGNET_METADATA_TIMEOUT_MS
          if (waitingForMetadata) {
            task.status = 'error'
            task.error =
              '获取超时：没有找到可用节点。'
            task.speed = 0
            task.updatedAt = Date.now()
            const gid = task.gid
            task.gid = ''
            void this.client.remove(gid).catch(() => undefined)
            changed = true
            continue
          }

          if (
            task.status !== nextStatus ||
            task.total !== total ||
            task.downloaded !== downloaded ||
            task.speed !== speed ||
            task.name !== nextName
          ) {
            task.status = nextStatus
            task.total = total
            task.downloaded = downloaded
            task.speed = speed
            task.name = nextName || task.name
            task.updatedAt = Date.now()
            if (nextStatus === 'error') {
              task.error = status.errorMessage || '下载失败'
            } else {
              task.error = undefined
            }

            if (
              nextStatus === 'completed' &&
              this.settings.autoInstall &&
              task.installStatus !== 'installed'
            ) {
              void this.install(task.id)
            }
            changed = true
          }
        } catch (error) {
          task.status = 'error'
          task.error = error instanceof Error ? error.message : String(error)
          changed = true
        }
      }

      if (changed) {
        this.emitSnapshot(true)
        this.saveSoon()
      }
    } finally {
      this.polling = false
    }
  }

  private mapStatus(status: string): DownloadStatus {
    switch (status) {
      case 'active':
        return 'downloading'
      case 'waiting':
        return 'queued'
      case 'paused':
        return 'paused'
      case 'complete':
        return 'completed'
      default:
        return 'error'
    }
  }

  private loadSettings(): void {
    if (!existsSync(this.settingsPath)) return
    try {
      const parsed = JSON.parse(readFileSync(this.settingsPath, 'utf8')) as Partial<DownloadSettings>
      const speedLimit = Number(parsed.speedLimit)
      const maxConcurrent = Number(parsed.maxConcurrent)
      if (Number.isFinite(speedLimit) && speedLimit >= 0) this.settings.speedLimit = Math.floor(speedLimit)
      if (Number.isFinite(maxConcurrent)) {
        this.settings.maxConcurrent = Math.max(1, Math.min(8, Math.floor(maxConcurrent)))
      }
      if (typeof parsed.autoInstall === 'boolean') {
        this.settings.autoInstall = parsed.autoInstall
      }
    } catch {
      // Ignore malformed settings.
    }
  }

  private saveSettings(): void {
    try {
      writeFileSync(this.settingsPath, JSON.stringify(this.settings, null, 2), 'utf8')
    } catch {
      // Settings persistence is best-effort.
    }
  }

  private load(): void {
    if (!existsSync(this.storePath)) return
    try {
      const parsed = JSON.parse(readFileSync(this.storePath, 'utf8')) as PersistedTask[]
      if (Array.isArray(parsed)) {
        this.tasks = parsed.map((task) => {
          const share = detectCloudShare(task.url)
          return {
            ...task,
            speedLimit: Number(task.speedLimit) || 0,
            installStatus:
              task.installStatus === 'installing' ? 'idle' : task.installStatus ?? 'idle',
            status: share ? 'error' : task.status,
            speed: share ? 0 : task.speed,
            error: share
              ? `${share.label}分享页不是文件直链，请先转存并获取直链后重新添加。`
              : task.status === 'error'
                ? task.error
                : undefined,
          }
        })
      }
    } catch {
      this.tasks = []
    }
  }

  private saveSoon(): void {
    if (this.saveTimer) clearTimeout(this.saveTimer)
    this.saveTimer = setTimeout(() => this.saveNow(), 500)
  }

  private saveNow(): void {
    if (this.saveTimer) {
      clearTimeout(this.saveTimer)
      this.saveTimer = null
    }
    try {
      writeFileSync(this.storePath, JSON.stringify(this.tasks, null, 2), 'utf8')
    } catch {
      // Persistence must never take down the downloader.
    }
  }

  private syncPolling(): void {
    const active = !this.stopped && !this.engineError && this.tasks.some(
      task => task.gid && (task.status === 'queued' || task.status === 'downloading'),
    )
    if (active && !this.pollTimer) this.pollTimer = setInterval(() => void this.poll(), 800)
    if (!active && this.pollTimer) {
      clearInterval(this.pollTimer)
      this.pollTimer = null
    }
  }

  private emitSnapshot(force = false): void {
    this.syncPolling()
    const snapshot = this.getSnapshot()
    const serialized = JSON.stringify(snapshot)
    if (!force && serialized === this.lastSerialized) return
    this.lastSerialized = serialized
    this.emit('update', snapshot)
  }
}
