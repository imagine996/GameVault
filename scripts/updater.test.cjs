const test = require('node:test')
const assert = require('node:assert/strict')
const { EventEmitter } = require('node:events')
const { readFileSync } = require('node:fs')
const { runInNewContext } = require('node:vm')
const ts = require('typescript')

// Exercise the actual IPC handlers and renderer predicate without opening Electron.
function load(file, sandbox = {}) {
  const source = readFileSync(require.resolve('../src/' + file + '.ts'), 'utf8')
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
  })
  const exports = {}
  runInNewContext(outputText, { ...sandbox, exports })
  return exports
}
const { hasUpdate } = load('shared/update')

function setup(arch, version = '0.0.5') {
  const autoUpdater = new EventEmitter()
  const app = { isPackaged: true, getVersion: () => version }
  const ipc = {}
  const ipcMain = { handle: (name, fn) => { ipc[name.slice(7)] = fn } }
  const modules = {
    electron: { app, ipcMain }, 'node:child_process': {}, 'node:path': require('node:path'),
    'node:fs': { existsSync: path => path.endsWith('app-update.yml') },
    'electron-updater': { autoUpdater },
  }
  const timeouts = {}
  const main = load('main/updater', {
    require: name => modules[name],
    process: { arch, resourcesPath: 'resources' },
    setInterval: () => ({ unref() {} }),
    setTimeout: (fn, ms) => { timeouts[ms] = fn; return { unref() {} } },
  })
  main.registerUpdaterIpc(() => null)
  main.initUpdater(() => null)
  return { autoUpdater, ipc, timeouts }
}

for (const [arch, label] of [['ia32', 'x86'], ['x64', 'x64']]) {
  test(label + ' checks, downloads, waits for confirmation and clears the icon after upgrade', async () => {
    const { autoUpdater, ipc, timeouts } = setup(arch)
    assert.equal(autoUpdater.channel, 'latest-' + label)
    assert.equal(autoUpdater.allowDowngrade, false)
    assert.equal(autoUpdater.autoDownload, false)
    assert.equal(autoUpdater.autoInstallOnAppQuit, false)
    assert.equal(hasUpdate(ipc.status()), false)
    const info = { version: '0.0.6', files: [{ url: 'GameVault-Setup-0.0.6-' + label + '.exe' }] }
    let checks = 0
    autoUpdater.checkForUpdates = async () => {
      checks++
      autoUpdater.emit('update-available', info)
    }
    await ipc.check()
    timeouts[5000]()
    assert.equal(checks, 1)
    assert.equal(hasUpdate(ipc.status()), true)
    autoUpdater.downloadUpdate = async () => {
      autoUpdater.emit('download-progress', { percent: 41.8 })
      assert.equal(ipc.status().percent, 42)
      assert.equal(hasUpdate(ipc.status()), true)
      await ipc.check()
      assert.equal(checks, 1)
      autoUpdater.emit('update-downloaded', info)
    }
    assert.equal((await ipc.download()).status, 'downloaded')
    assert.equal(hasUpdate(ipc.status()), true)
    let installs = 0
    autoUpdater.quitAndInstall = (silent, restart) => { if (silent && restart) installs++ }
    assert.equal(installs, 0)
    assert.equal(ipc.install(), true)
    assert.equal(ipc.install(), false)
    timeouts[700]()
    assert.equal(installs, 1)
    const next = setup(arch, info.version)
    next.autoUpdater.checkForUpdates = async () => next.autoUpdater.emit('update-not-available', info)
    assert.equal(hasUpdate(next.ipc.status()), false)
    assert.equal((await next.ipc.check()).status, 'not-available')
    assert.equal(hasUpdate(next.ipc.status()), false)
  })
}

test('rejects another CPU and keeps a confirmed update visible on network failure', async () => {
  const { autoUpdater, ipc } = setup('ia32')
  autoUpdater.checkForUpdates = async () => autoUpdater.emit('update-available', {
    version: '0.0.6', files: [{ url: 'GameVault-Setup-0.0.6-x64.exe' }],
  })
  assert.equal((await ipc.check()).status, 'error')
  assert.equal(hasUpdate(ipc.status()), false)
  assert.equal((await ipc.download()).status, 'error')
  autoUpdater.checkForUpdates = async () => autoUpdater.emit('update-available', {
    version: '0.0.6', files: [{ url: 'GameVault-Setup-0.0.6-x86.exe' }],
  })
  assert.equal((await ipc.check()).status, 'available')
  autoUpdater.downloadUpdate = async () => { throw new Error('offline') }
  assert.equal((await ipc.download()).status, 'error')
  assert.equal(hasUpdate(ipc.status()), true)
  autoUpdater.checkForUpdates = async () => autoUpdater.emit('update-not-available')
  assert.equal(hasUpdate(await ipc.check()), false)
})
