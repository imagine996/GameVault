import { EventEmitter } from 'node:events'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { app } from 'electron'

export type CloseBehavior = 'minimize-to-tray' | 'exit'

export interface AppSettings {
  minimizeOnPlay: boolean
  autoLaunch: boolean
  downloadNoSleep: boolean
  closeBehavior: CloseBehavior
  autoDeleteArchive: boolean
}

const DEFAULTS: AppSettings = {
  minimizeOnPlay: true,
  autoLaunch: false,
  downloadNoSleep: true,
  closeBehavior: 'minimize-to-tray',
  autoDeleteArchive: false,
}

export class AppSettingsStore extends EventEmitter {
  private readonly settingsPath: string
  private settings: AppSettings = { ...DEFAULTS }

  constructor(userDataDir: string) {
    super()
    this.settingsPath = join(userDataDir, 'settings.json')
  }

  async init(): Promise<void> {
    mkdirSync(app.getPath('userData'), { recursive: true })
    this.load()
    this.save()
    this.applyAutoLaunch()
  }

  get(): AppSettings {
    return { ...this.settings }
  }

  async update(patch: Partial<AppSettings>): Promise<AppSettings> {
    this.settings = {
      ...this.settings,
      ...this.sanitize(patch),
    }
    this.save()
    this.applyAutoLaunch()
    this.emit('update', this.get())
    return this.get()
  }

  private load(): void {
    if (!existsSync(this.settingsPath)) return
    try {
      const parsed = JSON.parse(readFileSync(this.settingsPath, 'utf8')) as Partial<AppSettings>
      this.settings = {
        ...DEFAULTS,
        ...this.sanitize(parsed),
      }
    } catch {
      this.settings = { ...DEFAULTS }
    }
  }

  private save(): void {
    try {
      writeFileSync(this.settingsPath, JSON.stringify(this.settings, null, 2), 'utf8')
    } catch {
      // Settings persistence is best-effort.
    }
  }

  private sanitize(patch: Partial<AppSettings>): Partial<AppSettings> {
    const next: Partial<AppSettings> = {}
    if (typeof patch.minimizeOnPlay === 'boolean') next.minimizeOnPlay = patch.minimizeOnPlay
    if (typeof patch.autoLaunch === 'boolean') next.autoLaunch = patch.autoLaunch
    if (typeof patch.downloadNoSleep === 'boolean') next.downloadNoSleep = patch.downloadNoSleep
    if (typeof patch.autoDeleteArchive === 'boolean') {
      next.autoDeleteArchive = patch.autoDeleteArchive
    }
    if (patch.closeBehavior === 'minimize-to-tray' || patch.closeBehavior === 'exit') {
      next.closeBehavior = patch.closeBehavior
    }
    return next
  }

  private applyAutoLaunch(): void {
    try {
      app.setLoginItemSettings({
        openAtLogin: this.settings.autoLaunch,
        path: process.execPath,
        args: app.isPackaged ? [] : ['.'],
      })
    } catch {
      // Not available in every environment (e.g. portable builds).
    }
  }
}
