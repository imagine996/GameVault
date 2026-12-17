import {
  app,
  BrowserWindow,
  Menu,
  Tray,
  dialog,
  nativeImage,
  ipcMain,
  powerSaveBlocker,
  shell,
} from 'electron'
import { basename, extname, join } from 'node:path'
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { DownloadManager } from './download/manager'
import { playerTools } from './playerTools'
import { GameLibrary } from './library'
import { AppSettingsStore, type AppSettings } from './settings'
import { initUpdater, registerUpdaterIpc } from './updater'

const bootLogPath = process.env['GAMEVAULT_BOOT_LOG']
function bootLog(message: string): void {
  if (!bootLogPath) return
  try {
    appendFileSync(bootLogPath, `${new Date().toISOString()} ${message}\n`, 'utf8')
  } catch {
    // Diagnostics must never break startup.
  }
}

app.commandLine.appendSwitch('disable-crash-reporter')
app.commandLine.appendSwitch('disable-breakpad')
app.commandLine.appendSwitch('disable-crashpad')
bootLog('module loaded')
process.on('uncaughtException', (error) => bootLog(`uncaught: ${error.stack ?? error.message}`))
process.on('unhandledRejection', (reason) => bootLog(`unhandled: ${String(reason)}`))

const isDev = !app.isPackaged
let mainWindow: BrowserWindow | null = null
let manager: DownloadManager | null = null
let library: GameLibrary | null = null
let settingsStore: AppSettingsStore | null = null
let tray: Tray | null = null
let forceQuit = false
let sleepBlockerId: number | null = null

function resolveAppIconPath(): string {
  return app.isPackaged
    ? join(process.resourcesPath, 'icon.png')
    : join(app.getAppPath(), 'resources', 'icon.png')
}

function resolveTrayIconPath(): string {
  return app.isPackaged
    ? join(process.resourcesPath, 'icon.ico')
    : join(app.getAppPath(), 'resources', 'icon.ico')
}

function showMainWindow(): void {
  if (!mainWindow) {
    createWindow()
    return
  }
  if (mainWindow.isMinimized()) mainWindow.restore()
  mainWindow.show()
  mainWindow.focus()
}

function ensureTray(): void {
  if (tray) return
  try {
    const icon = nativeImage.createFromPath(resolveTrayIconPath())
    tray = new Tray(icon.isEmpty() ? nativeImage.createEmpty() : icon)
    tray.setToolTip('GameVault')
    tray.setContextMenu(
      Menu.buildFromTemplate([
        { label: '显示 GameVault', click: () => showMainWindow() },
        { type: 'separator' },
        {
          label: '退出',
          click: () => {
            forceQuit = true
            app.quit()
          },
        },
      ]),
    )
    tray.on('click', () => showMainWindow())
  } catch {
    tray = null
  }
}

function refreshNoSleep(): void {
  const enabled = settingsStore?.get().downloadNoSleep ?? false
  const hasActiveDownload =
    manager
      ?.getSnapshot()
      .tasks.some((task) => task.status === 'downloading' || task.status === 'queued') ?? false
  const shouldBlock = enabled && hasActiveDownload

  if (shouldBlock && sleepBlockerId === null) {
    sleepBlockerId = powerSaveBlocker.start('prevent-app-suspension')
  } else if (!shouldBlock && sleepBlockerId !== null) {
    if (powerSaveBlocker.isStarted(sleepBlockerId)) powerSaveBlocker.stop(sleepBlockerId)
    sleepBlockerId = null
  }
}

// Keep Electron state inside the workspace during development / sandboxed runs.
if (process.env['GAMEVAULT_USER_DATA']) {
  app.setPath('userData', process.env['GAMEVAULT_USER_DATA'])
}

function resolveAria2Path(): string {
  return app.isPackaged
    ? join(process.resourcesPath, 'bin', 'aria2c.exe')
    : join(app.getAppPath(), 'resources', 'aria2', process.arch, 'aria2c.exe')
}

function resolveSevenZipPath(): string {
  return app.isPackaged
    ? join(process.resourcesPath, 'bin', '7zr.exe')
    : join(app.getAppPath(), 'resources', 'bin', '7zr.exe')
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1120,
    minHeight: 720,
    show: false,
    frame: false,
    backgroundColor: '#100f0d',
    title: 'GameVault',
    icon: resolveAppIconPath(),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  Menu.setApplicationMenu(null)

  mainWindow.on('ready-to-show', () => {
    mainWindow?.show()
  })

  mainWindow.on('close', (event) => {
    if (forceQuit || process.env['GAMEVAULT_SCREENSHOT']) return
    const behavior = settingsStore?.get().closeBehavior ?? 'minimize-to-tray'
    if (behavior === 'minimize-to-tray') {
      event.preventDefault()
      ensureTray()
      mainWindow?.hide()
    } else {
      forceQuit = true
    }
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    void shell.openExternal(url)
    return { action: 'deny' }
  })

  const devUrl = process.env['ELECTRON_RENDERER_URL']
  const openDrawer = process.env['GAMEVAULT_OPEN_DRAWER'] === '1'
  const pageHash =
    process.env['GAMEVAULT_OPEN_PAGE'] === 'library'
      ? 'library'
      : process.env['GAMEVAULT_OPEN_PAGE'] === 'settings'
        ? 'settings'
        : process.env['GAMEVAULT_OPEN_PAGE'] === 'discover'
          ? 'discover'
          : process.env['GAMEVAULT_OPEN_PAGE'] === 'account'
            ? 'account'
            : process.env['GAMEVAULT_OPEN_PAGE'] === 'notifications'
              ? 'notifications'
              : openDrawer
          ? 'downloads'
          : undefined
  if (isDev && devUrl) {
    void mainWindow.loadURL(`${devUrl}${pageHash ? `#${pageHash}` : ''}`)
  } else {
    void mainWindow.loadFile(
      join(__dirname, '../renderer/index.html'),
      pageHash ? { hash: pageHash } : undefined,
    )
  }

  const screenshotPath = process.env['GAMEVAULT_SCREENSHOT']
  if (screenshotPath) {
    mainWindow.webContents.once('did-finish-load', () => {
      const delay = Number(process.env['GAMEVAULT_SCREENSHOT_DELAY'] ?? 2200)
      setTimeout(() => {
        void (async () => {
          if (!mainWindow) return
          if (process.env['GAMEVAULT_DEBUG_DOM']) {
            const info = await mainWindow.webContents.executeJavaScript(`({
              app: document.querySelector('.app')?.className ?? '',
              topbar: document.querySelectorAll('.topbar').length,
              search: document.querySelectorAll('.topbar .search').length,
              library: document.querySelectorAll('.library-view').length,
              workspace: (() => {
                const el = document.querySelector('.workspace');
                if (!el) return null;
                const style = getComputedStyle(el);
                return {
                  clientHeight: el.clientHeight,
                  scrollHeight: el.scrollHeight,
                  scrollTop: el.scrollTop,
                  overflow: style.overflow,
                };
              })(),
              home: (() => {
                const el = document.querySelector('.home-page');
                if (!el) return null;
                const style = getComputedStyle(el);
                return {
                  clientHeight: el.clientHeight,
                  scrollHeight: el.scrollHeight,
                  height: style.height,
                  overflow: style.overflow,
                };
              })(),
              text: document.body.innerText.slice(0, 160)
            })`)
            writeFileSync(
              join(app.getPath('temp'), 'gamevault-dom.json'),
              JSON.stringify(info, null, 2),
              'utf8',
            )
          }
          if (process.env['GAMEVAULT_SCROLL_HOME']) {
            await mainWindow.webContents.executeJavaScript(
              `(() => { const el = document.querySelector('.workspace'); if (el) el.scrollTop = ${Number(process.env['GAMEVAULT_SCROLL_HOME']) || 0}; })()`,
            )
          }
          if (process.env['GAMEVAULT_DISCOVER_DETAIL'] === '1') {
            await mainWindow.webContents.executeJavaScript(
              "document.querySelector('.discover-card')?.click()",
            )
            await new Promise((resolve) => setTimeout(resolve, 500))
          }
          if (process.env['GAMEVAULT_CLOSE_AUTH'] === '1') {
            await mainWindow.webContents.executeJavaScript(
              "document.querySelector('.resource-auth-close')?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }))",
            )
            await new Promise((resolve) => setTimeout(resolve, 300))
          }
          if (process.env['GAMEVAULT_USER_MENU'] === '1') {
            await mainWindow.webContents.executeJavaScript(
              "document.querySelector('.user-avatar')?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }))",
            )
            await new Promise((resolve) => setTimeout(resolve, 400))
          }
          if (process.env['GAMEVAULT_RESOURCE_PANEL'] === '1') {
            await mainWindow.webContents.executeJavaScript(
              "document.querySelector('.discover-card')?.click()",
            )
            await new Promise((resolve) => setTimeout(resolve, 400))
            await mainWindow.webContents.executeJavaScript(
              "document.querySelector('.discover-detail-get')?.click()",
            )
            await new Promise((resolve) => setTimeout(resolve, 800))
          }
          if (process.env['GAMEVAULT_SCREENSHOT_DRAWER'] === '1') {
            await mainWindow.webContents.executeJavaScript(
              "document.querySelector('.download-btn')?.click()",
            )
            await new Promise((resolve) => setTimeout(resolve, 700))
          }
          const image = await mainWindow.webContents.capturePage()
          writeFileSync(screenshotPath, image.toPNG())
          app.quit()
        })()
      }, delay)
    })
  }
}

function registerIpc(): void {
  ipcMain.on('window:minimize', () => mainWindow?.minimize())
  ipcMain.on('window:toggle-maximize', () => {
    if (!mainWindow) return
    if (mainWindow.isMaximized()) mainWindow.unmaximize()
    else mainWindow.maximize()
  })
  ipcMain.on('window:close', () => mainWindow?.close())

  ipcMain.handle('settings:get', () => settingsStore?.get() ?? null)
  ipcMain.handle('settings:update', async (_event, patch: Record<string, unknown>) => {
    if (!settingsStore) throw new Error('设置未初始化')
    const next = await settingsStore.update(patch as Partial<AppSettings>)
    refreshNoSleep()
    return next
  })

  ipcMain.handle('download:list', () => manager?.getSnapshot() ?? { tasks: [], engineError: '下载管理器未初始化', downloadDir: '' })

  ipcMain.handle('download:add', async (_event, url: string) => {
    if (!manager) throw new Error('下载管理器未初始化')
    return manager.add(url)
  })

  ipcMain.handle('download:pause', async (_event, id: string) => {
    if (!manager) throw new Error('下载管理器未初始化')
    await manager.pause(id)
  })

  ipcMain.handle('download:resume', async (_event, id: string) => {
    if (!manager) throw new Error('下载管理器未初始化')
    await manager.resume(id)
  })

  ipcMain.handle('download:remove', async (_event, id: string) => {
    if (!manager) throw new Error('下载管理器未初始化')
    await manager.remove(id)
  })

  ipcMain.handle('download:reveal', (_event, id: string) => {
    if (!manager) return
    const path = manager.filePathFor(id)
    if (path) shell.showItemInFolder(path)
    else void shell.openPath(manager.getDownloadDir())
  })

  ipcMain.handle('download:open-dir', () => {
    if (!manager) return
    void shell.openPath(manager.getDownloadDir())
  })

  ipcMain.handle('download:set-speed-limit', async (_event, bytesPerSecond: number) => {
    if (!manager) throw new Error('下载管理器未初始化')
    await manager.setSpeedLimit(bytesPerSecond)
  })

  ipcMain.handle('download:set-max-concurrent', async (_event, count: number) => {
    if (!manager) throw new Error('下载管理器未初始化')
    await manager.setMaxConcurrent(count)
  })

  ipcMain.handle('download:set-task-limit', async (_event, id: string, bytesPerSecond: number) => {
    if (!manager) throw new Error('下载管理器未初始化')
    await manager.setTaskSpeedLimit(id, bytesPerSecond)
  })

  ipcMain.handle('download:set-auto-install', async (_event, enabled: boolean) => {
    if (!manager) throw new Error('下载管理器未初始化')
    await manager.setAutoInstall(enabled)
  })

  ipcMain.handle('download:install', async (_event, id: string) => {
    if (!manager) throw new Error('下载管理器未初始化')
    await manager.install(id)
  })

  ipcMain.handle('library:list', () => library?.list() ?? [])
  ipcMain.handle('library:import-local', async () => {
    if (!mainWindow) throw new Error('窗口未初始化')
    const picked = await dialog.showOpenDialog(mainWindow, {
      title: '添加本地安装包',
      properties: ['openFile'],
      filters: [
        { name: '安装包', extensions: ['exe', 'msi', 'zip', '7z'] },
        { name: '所有文件', extensions: ['*'] },
      ],
    })
    if (picked.canceled || !picked.filePaths[0]) return { canceled: true }
    const file = picked.filePaths[0]
    const ext = extname(file).toLowerCase()
    const name = basename(file)

    if (ext === '.exe' || ext === '.msi') {
      const error = await shell.openPath(file)
      if (error) throw new Error(error)
      return { canceled: false, kind: 'installer', name, path: file }
    }

    if (ext === '.zip' || ext === '.7z') {
      if (!manager) throw new Error('下载管理器未初始化')
      const target = await manager.importLocalArchive(file)
      await shell.openPath(target)
      return { canceled: false, kind: 'archive', name, path: target }
    }

    throw new Error('只支持 .exe / .msi / .zip / .7z 本地安装包')
  })
  ipcMain.handle('library:add', async () => {
    if (!mainWindow) throw new Error('窗口未初始化')
    if (!library) throw new Error('游戏库未初始化')
    const picked = await dialog.showOpenDialog(mainWindow, {
      title: '添加游戏',
      properties: ['openFile'],
      filters: [{ name: '游戏程序', extensions: ['exe'] }],
    })
    if (picked.canceled || !picked.filePaths[0]) return null
    return library.addManual(picked.filePaths[0])
  })

  ipcMain.handle('library:refresh', async () => {
    if (!library) throw new Error('游戏库未初始化')
    await library.refresh()
    return library.list()
  })
  ipcMain.handle('library:launch', async (_event, id: string) => {
    if (!library) throw new Error('游戏库未初始化')
    await library.launch(id)
    if (settingsStore?.get().minimizeOnPlay) mainWindow?.minimize()
  })
  ipcMain.handle('library:repair', async (_event, id: string) => {
    if (!library) throw new Error('游戏库未初始化')
    return library.repair(id)
  })
  ipcMain.handle('library:open-directory', async (_event, id: string) => {
    if (!library) throw new Error('游戏库未初始化')
    const directory = library.getInstallDir(id)
    // Explorer is much faster than waiting for shell.openPath to settle.
    const child = spawn('explorer.exe', [directory], {
      detached: true,
      stdio: 'ignore',
      windowsHide: false,
    })
    child.once('error', () => {
      void shell.openPath(directory)
    })
    child.unref()
    return directory
  })
  ipcMain.handle('library:environment', async (_event, id: string) => {
    if (!library) throw new Error('游戏库未初始化')
    return library.environment(id)
  })
  ipcMain.handle('library:install-environment', async (_event, id: string) => {
    if (!library) throw new Error('游戏库未初始化')
    return library.installEnvironment(id)
  })
  ipcMain.handle('library:uninstall', async (_event, id: string) => {
    if (!library) throw new Error('游戏库未初始化')
    return library.uninstall(id)
  })
}

async function bootstrap(): Promise<void> {
  bootLog('bootstrap start')
  const downloadDir =
    process.env['GAMEVAULT_DOWNLOAD_DIR'] ?? join(app.getPath('downloads'), 'GameVault')
  const installDir = process.env['GAMEVAULT_INSTALL_DIR'] ?? join(downloadDir, 'Installed')
  mkdirSync(downloadDir, { recursive: true })
  mkdirSync(installDir, { recursive: true })

  settingsStore = new AppSettingsStore(app.getPath('userData'))
  await settingsStore.init()
  settingsStore.on('update', () => refreshNoSleep())

  manager = new DownloadManager({
    binaryPath: resolveAria2Path(),
    sevenZipPath: resolveSevenZipPath(),
    downloadDir,
    installDir,
    userDataDir: app.getPath('userData'),
    getAutoDeleteArchive: () => settingsStore?.get().autoDeleteArchive ?? false,
  })
  manager.on('update', (snapshot) => {
    mainWindow?.webContents.send('download:progress', snapshot)
    refreshNoSleep()
  })

  bootLog('manager init start')
  await manager.init()
  bootLog(`manager init done error=${manager.getSnapshot().engineError ?? 'none'}`)

  library = new GameLibrary(app.getPath('userData'))
  playerTools(library,()=>{if(settingsStore?.get().minimizeOnPlay)mainWindow?.minimize()})
  library.on('update', (games) => {
    mainWindow?.webContents.send('library:update', games)
  })
  try {
    await library.init()
    bootLog(`library init done count=${library.list().length}`)
  } catch (error) {
    bootLog(`library init failed: ${error instanceof Error ? error.message : String(error)}`)
  }

  registerIpc()
  registerUpdaterIpc(() => mainWindow)
  createWindow()
  initUpdater(() => mainWindow)
  bootLog('window created')

  const testSpeedLimit = Number(process.env['GAMEVAULT_TEST_SPEED_LIMIT'] ?? 0)
  if (testSpeedLimit > 0) {
    await manager.setSpeedLimit(testSpeedLimit)
  }
  const testConcurrency = Number(process.env['GAMEVAULT_TEST_CONCURRENCY'] ?? 0)
  if (testConcurrency > 0) {
    await manager.setMaxConcurrent(testConcurrency)
  }
  if (process.env['GAMEVAULT_TEST_AUTO_INSTALL'] === '1') {
    await manager.setAutoInstall(true)
  }

  const testUrls = (process.env['GAMEVAULT_TEST_URLS'] ?? process.env['GAMEVAULT_TEST_URL'] ?? '')
    .split('|')
    .map((value) => value.trim())
    .filter(Boolean)

  const testTaskLimit = Number(process.env['GAMEVAULT_TEST_TASK_LIMIT'] ?? 0)
  for (const [index, url] of testUrls.entries()) {
    try {
      const task = await manager.add(url)
      if (index === 0 && testTaskLimit > 0) {
        await manager.setTaskSpeedLimit(task.id, testTaskLimit)
      }
    } catch (error) {
      console.warn('[download] test task failed:', error)
    }
  }

  if (manager.getSnapshot().engineError) {
    console.warn('[download] engine error:', manager.getSnapshot().engineError)
  }
}

const gotLock = app.requestSingleInstanceLock()
if (!gotLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore()
      mainWindow.focus()
    }
  })

  app.whenReady().then(() => {
    bootLog('app ready')
    app.setAppUserModelId('com.gamevault.desktop')
    void bootstrap().catch((error) => {
      bootLog(`bootstrap failed: ${error instanceof Error ? error.stack : String(error)}`)
    })
  })

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit()
  })

  app.on('before-quit', () => {
    forceQuit = true
    if (sleepBlockerId !== null) {
      if (powerSaveBlocker.isStarted(sleepBlockerId)) powerSaveBlocker.stop(sleepBlockerId)
      sleepBlockerId = null
    }
    void manager?.shutdown()
  })
}
