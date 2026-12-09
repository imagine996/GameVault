export type DownloadStatus = 'queued' | 'downloading' | 'paused' | 'completed' | 'error'
export type InstallStatus = 'idle' | 'installing' | 'installed' | 'failed'

export interface DownloadTask {
  id: string
  gid: string
  name: string
  url: string
  protocol: 'http' | 'magnet' | 'thunder'
  status: DownloadStatus
  total: number
  downloaded: number
  speed: number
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
  speedLimit: number
  maxConcurrent: number
  autoInstall: boolean
}

export interface DownloadSnapshot {
  tasks: DownloadTask[]
  engineError: string | null
  downloadDir: string
  settings: DownloadSettings
}
