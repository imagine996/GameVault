import type { DownloadSnapshot } from './types'

export interface LibraryEnvironmentReport {
  vcRedistX64: boolean
  vcRedistX86: boolean
  directX: boolean
  bundled: Array<{ name: string; path: string }>
}

export interface LibraryGamePayload {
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
  source: string
}

export interface AppSettingsPayload {
  minimizeOnPlay: boolean
  autoLaunch: boolean
  downloadNoSleep: boolean
  closeBehavior: 'minimize-to-tray' | 'exit'
  autoDeleteArchive: boolean
}

export interface UpdateStatePayload {
  status:
    | 'dev'
    | 'idle'
    | 'checking'
    | 'available'
    | 'not-available'
    | 'downloading'
    | 'downloaded'
    | 'error'
  version?: string
  percent?: number
  message?: string
}

export interface GameVaultApi {
  updater: {
    version: () => Promise<string>
    status: () => Promise<UpdateStatePayload>
    check: () => Promise<UpdateStatePayload>
    download: () => Promise<UpdateStatePayload>
    install: () => Promise<boolean>
    onStatus: (callback: (state: UpdateStatePayload) => void) => () => void
  }
  settings: {
    get: () => Promise<AppSettingsPayload>
    update: (patch: Partial<AppSettingsPayload>) => Promise<AppSettingsPayload>
  }
  library: {
    list: () => Promise<LibraryGamePayload[]>
    refresh: () => Promise<LibraryGamePayload[]>
    steam: () => Promise<number|null>
    backup: () => Promise<string|undefined>
    modLauncher:(id:string,action:'choose'|'launch'|'clear')=>Promise<void>
    add: () => Promise<LibraryGamePayload | null>
    launch: (id: string) => Promise<void>
    repair: (id: string) => Promise<{ ok: boolean; message: string }>
    openDirectory: (id: string) => Promise<string>
    environment: (id: string) => Promise<LibraryEnvironmentReport>
    installEnvironment: (id: string) => Promise<{ ok: boolean; message: string }>
    uninstall: (id: string) => Promise<{ removed: boolean; message: string }>
    importLocal: () => Promise<{
      canceled: boolean
      kind?: 'installer' | 'archive'
      name?: string
      path?: string
    }>
    onUpdate: (callback: (games: LibraryGamePayload[]) => void) => () => void
  }
  window: {
    minimize: () => void
    toggleMaximize: () => void
    close: () => void
  }
  download: {
    list: () => Promise<DownloadSnapshot>
    add: (url: string) => Promise<unknown>
    pause: (id: string) => Promise<void>
    resume: (id: string) => Promise<void>
    remove: (id: string) => Promise<void>
    reveal: (id: string) => Promise<void>
    openDir: () => Promise<void>
    setSpeedLimit: (bytesPerSecond: number) => Promise<void>
    setMaxConcurrent: (count: number) => Promise<void>
    setTaskLimit: (id: string, bytesPerSecond: number) => Promise<void>
    setAutoInstall: (enabled: boolean) => Promise<void>
    install: (id: string) => Promise<void>
    onProgress: (callback: (snapshot: DownloadSnapshot) => void) => () => void
  }
}

declare global {
  interface Window {
    api: GameVaultApi
  }
}
