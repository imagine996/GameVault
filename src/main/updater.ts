import { app, ipcMain, type BrowserWindow } from 'electron'
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { basename, join } from 'node:path'

import type { UpdateStatePayload as UpdateState } from '../shared/update'

type Updater = {
  channel: string
  allowDowngrade: boolean
  allowPrerelease: boolean
  disableWebInstaller: boolean
  autoDownload: boolean
  autoInstallOnAppQuit: boolean
  checkForUpdates: () => Promise<unknown>
  downloadUpdate: () => Promise<unknown>
  quitAndInstall: (isSilent?: boolean, isForceRunAfter?: boolean) => void
  on: (event: string, callback: (...args: any[]) => void) => void
}

let updater: Updater | null = null
const installed = {
  currentVersion: app.getVersion(),
  arch: process.arch === 'ia32' ? 'x86' : 'x64',
} as const
let state: UpdateState = { ...installed, status: 'idle' }

function send(getWindow: () => BrowserWindow | null): void {
  const win = getWindow()
  if (win && !win.isDestroyed()) win.webContents.send('update:status', state)
}

function setState(next: Omit<UpdateState, keyof typeof installed>, getWindow: () => BrowserWindow | null): void {
  state = { ...installed, ...next }
  send(getWindow)
}

function failed(getWindow: () => BrowserWindow | null): void {
  if (state.status === 'error') return
  const message = state.status === 'downloading' ? '下载失败，请检查网络后重试。'
    : state.status === 'installing' ? '安装失败，请重新下载或前往发布页安装。'
    : '暂时无法检查更新，请检查网络或稍后重试。'
  setState({ status: 'error', version: state.version, message }, getWindow)
}

export function initUpdater(getWindow: () => BrowserWindow | null): void {
  if (!app.isPackaged) {
    setState({ status: 'dev', message: '开发版不检查更新' }, getWindow)
    return
  }
  if (!existsSync(join(process.resourcesPath, 'app-update.yml'))) {
    setState({ status: 'disabled', message: '请从 GitHub 发布页安装最新版本。' }, getWindow)
    return
  }
  try {
    const { autoUpdater } = require('electron-updater') as { autoUpdater: Updater }
    updater = autoUpdater
    updater.channel = 'latest-' + installed.arch
    // Setting a custom channel enables downgrades by default in electron-updater.
    updater.allowDowngrade = false
    updater.allowPrerelease = false
    updater.disableWebInstaller = true
    updater.autoDownload = false
    updater.autoInstallOnAppQuit = false
    updater.on('update-available', (info: { version: string; files: { url: string }[] }) => {
      const expected = `GameVault-Setup-${info.version}-${installed.arch}.exe`
      if (info.files?.length !== 1 || info.files[0].url !== expected) {
        setState({ status: 'error', message: '更新包与当前版本不匹配，请稍后重试。' }, getWindow)
        return
      }
      setState({ status: 'available', version: info.version }, getWindow)
    })
    updater.on('update-not-available', () =>
      setState({ status: 'not-available' }, getWindow),
    )
    updater.on('download-progress', (progress: { percent?: number }) =>
      setState(
        { status: 'downloading', version: state.version, percent: Math.min(100, Math.max(0, Math.round(Number(progress.percent) || 0))) },
        getWindow,
      ),
    )
    updater.on('update-downloaded', (info: { version?: string }) =>
      setState({ status: 'downloaded', version: info.version }, getWindow),
    )
    updater.on('error', () => failed(getWindow))
    setTimeout(() => {
      if (state.status === 'idle') void checkForUpdates(getWindow)
    }, 5000).unref()
    setInterval(() => {
      if (!state.version) void checkForUpdates(getWindow)
    }, 6 * 60 * 60 * 1000).unref()
  } catch {
    updater = null
    setState({ status: 'disabled', message: '更新服务未启动，请从发布页重新安装。' }, getWindow)
  }
}

async function checkForUpdates(getWindow: () => BrowserWindow | null): Promise<UpdateState> {
  if (!updater || !['idle', 'not-available', 'error', 'available'].includes(state.status)) return state
  setState({ status: 'checking', version: state.version }, getWindow)
  try {
    await updater.checkForUpdates()
  } catch {
    failed(getWindow)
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
    child.on('error', () => { /* Progress window is optional. */ })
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
      setState({ status: 'downloading', version: state.version, percent: 0 }, getWindow)
      await updater.downloadUpdate()
    } catch {
      failed(getWindow)
    }
    return state
  })
  ipcMain.handle('update:install', () => {
    if (!updater || state.status !== 'downloaded') return false
    setState({ status: 'installing', version: state.version }, getWindow)
    launchUpdateProgress()
    setTimeout(() => {
      try {
        updater?.quitAndInstall(true, true)
      } catch {
        failed(getWindow)
      }
    }, 700)
    return true
  })
}
