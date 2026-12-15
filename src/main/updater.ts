import { app, ipcMain, type BrowserWindow } from 'electron'
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { basename, join } from 'node:path'

export type UpdateStatus =
  | 'dev'
  | 'idle'
  | 'checking'
  | 'available'
  | 'not-available'
  | 'downloading'
  | 'downloaded'
  | 'error'

export interface UpdateState {
  status: UpdateStatus
  version?: string
  percent?: number
  message?: string
}

type Updater = {
  autoDownload: boolean
  autoInstallOnAppQuit: boolean
  checkForUpdates: () => Promise<unknown>
  downloadUpdate: () => Promise<unknown>
  quitAndInstall: (isSilent?: boolean, isForceRunAfter?: boolean) => void
  on: (event: string, callback: (...args: any[]) => void) => void
}

let updater: Updater | null = null
let state: UpdateState = { status: 'idle' }

function send(getWindow: () => BrowserWindow | null): void {
  getWindow()?.webContents.send('update:status', state)
}

function setState(next: UpdateState, getWindow: () => BrowserWindow | null): void {
  state = next
  send(getWindow)
}

export function initUpdater(getWindow: () => BrowserWindow | null): void {
  if (!app.isPackaged) {
    state = { status: 'dev', version: app.getVersion(), message: '开发版不检查更新' }
    return
  }
  if (!existsSync(join(process.resourcesPath, 'app-update.yml'))) {
    state = { status: 'idle', version: app.getVersion(), message: '解压版请前往 GitHub Releases 更新' }
    return
  }
  try {
    const { autoUpdater } = require('electron-updater') as { autoUpdater: Updater }
    updater = autoUpdater
    updater.autoDownload = false
    updater.autoInstallOnAppQuit = false
    updater.on('checking-for-update', () => setState({ status: 'checking' }, getWindow))
    updater.on('update-available', (info: { version?: string }) =>
      setState({ status: 'available', version: info.version }, getWindow),
    )
    updater.on('update-not-available', () =>
      setState({ status: 'not-available', version: app.getVersion() }, getWindow),
    )
    updater.on('download-progress', (progress: { percent?: number }) =>
      setState(
        { status: 'downloading', percent: Math.round(Number(progress.percent) || 0) },
        getWindow,
      ),
    )
    updater.on('update-downloaded', (info: { version?: string }) =>
      setState({ status: 'downloaded', version: info.version }, getWindow),
    )
    updater.on('error', (error: Error) =>
      setState({ status: 'error', message: error.message }, getWindow),
    )
    setTimeout(() => {
      void checkForUpdates(getWindow)
    }, 5000)
  } catch (error) {
    state = {
      status: 'error',
      version: app.getVersion(),
      message: error instanceof Error ? error.message : String(error),
    }
  }
}

async function checkForUpdates(getWindow: () => BrowserWindow | null): Promise<UpdateState> {
  if (!updater) {
    state = { status: app.isPackaged ? 'error' : 'dev', version: app.getVersion() }
    send(getWindow)
    return state
  }
  try {
    await updater.checkForUpdates()
  } catch (error) {
    setState(
      { status: 'error', message: error instanceof Error ? error.message : String(error) },
      getWindow,
    )
  }
  return state
}

function launchUpdateProgress(): void {
  const script = app.isPackaged
    ? join(process.resourcesPath, 'updater', 'update-progress.ps1')
    : join(app.getAppPath(), 'resources', 'updater', 'update-progress.ps1')
  if (!existsSync(script)) return
  const powershell = join(
    process.env['SystemRoot'] ?? 'C:\\Windows',
    'System32',
    'WindowsPowerShell',
    'v1.0',
    'powershell.exe',
  )
  try {
    const child = spawn(
      powershell,
      [
        '-NoProfile',
        '-ExecutionPolicy',
        'Bypass',
        '-WindowStyle',
        'Hidden',
        '-File',
        script,
        '-AppProcessName',
        basename(process.execPath, '.exe'),
        '-OldProcessId',
        String(process.pid),
      ],
      { detached: true, stdio: 'ignore', windowsHide: true },
    )
    child.unref()
  } catch {
    // The installer can still complete without the progress window.
  }
}

export function registerUpdaterIpc(getWindow: () => BrowserWindow | null): void {
  ipcMain.handle('update:version', () => app.getVersion())
  ipcMain.handle('update:status', () => state)
  ipcMain.handle('update:check', () => checkForUpdates(getWindow))
  ipcMain.handle('update:download', async () => {
    if (!updater || state.status !== 'available') return state
    try {
      setState({ status: 'downloading', percent: 0 }, getWindow)
      await updater.downloadUpdate()
    } catch (error) {
      setState(
        { status: 'error', message: error instanceof Error ? error.message : String(error) },
        getWindow,
      )
    }
    return state
  })
  ipcMain.handle('update:install', () => {
    if (!updater || state.status !== 'downloaded') return false
    launchUpdateProgress()
    setTimeout(() => updater?.quitAndInstall(true, true), 700)
    return true
  })
}
