import { contextBridge, ipcRenderer } from 'electron'

const api = {
  window: {
    minimize: () => ipcRenderer.send('window:minimize'),
    toggleMaximize: () => ipcRenderer.send('window:toggle-maximize'),
    close: () => ipcRenderer.send('window:close'),
  },
  settings: {
    get: () => ipcRenderer.invoke('settings:get'),
    update: (patch: Record<string, unknown>) => ipcRenderer.invoke('settings:update', patch),
  },
  library: {
    list: () => ipcRenderer.invoke('library:list'),
    refresh: () => ipcRenderer.invoke('library:refresh'),
    add: () => ipcRenderer.invoke('library:add'),
    launch: (id: string) => ipcRenderer.invoke('library:launch', id),
    repair: (id: string) => ipcRenderer.invoke('library:repair', id),
    openDirectory: (id: string) => ipcRenderer.invoke('library:open-directory', id),
    environment: (id: string) => ipcRenderer.invoke('library:environment', id),
    installEnvironment: (id: string) =>
      ipcRenderer.invoke('library:install-environment', id),
    uninstall: (id: string) => ipcRenderer.invoke('library:uninstall', id),
    importLocal: () => ipcRenderer.invoke('library:import-local'),
    onUpdate: (callback: (games: unknown[]) => void) => {
      const handler = (_event: unknown, games: unknown[]) => callback(games)
      ipcRenderer.on('library:update', handler)
      return () => ipcRenderer.removeListener('library:update', handler)
    },
  },
  download: {
    list: () => ipcRenderer.invoke('download:list'),
    add: (url: string) => ipcRenderer.invoke('download:add', url),
    pause: (id: string) => ipcRenderer.invoke('download:pause', id),
    resume: (id: string) => ipcRenderer.invoke('download:resume', id),
    remove: (id: string) => ipcRenderer.invoke('download:remove', id),
    reveal: (id: string) => ipcRenderer.invoke('download:reveal', id),
    openDir: () => ipcRenderer.invoke('download:open-dir'),
    setSpeedLimit: (bytesPerSecond: number) =>
      ipcRenderer.invoke('download:set-speed-limit', bytesPerSecond),
    setMaxConcurrent: (count: number) => ipcRenderer.invoke('download:set-max-concurrent', count),
    setTaskLimit: (id: string, bytesPerSecond: number) =>
      ipcRenderer.invoke('download:set-task-limit', id, bytesPerSecond),
    setAutoInstall: (enabled: boolean) => ipcRenderer.invoke('download:set-auto-install', enabled),
    install: (id: string) => ipcRenderer.invoke('download:install', id),
    onProgress: (callback: (snapshot: unknown) => void) => {
      const handler = (_event: unknown, snapshot: unknown) => callback(snapshot)
      ipcRenderer.on('download:progress', handler)
      return () => ipcRenderer.removeListener('download:progress', handler)
    },
  },
}

contextBridge.exposeInMainWorld('api', api)
