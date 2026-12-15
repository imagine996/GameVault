import { dialog, ipcMain, shell } from 'electron'
import { cp, lstat, mkdtemp, readdir, readFile, stat } from 'node:fs/promises'
import { basename, join, relative, resolve, isAbsolute, sep } from 'node:path'
import { realpath } from 'node:fs/promises'
import type { GameLibrary } from './library'

export async function scanSteam(folder: string) {
  const roots = new Set([
    basename(folder).toLowerCase() === 'steamapps' ? folder : join(folder, 'steamapps'),
  ])
  const folders = await readFile(join([...roots][0], 'libraryfolders.vdf'), 'utf8').catch(() => '')
  for (const [, path] of folders.matchAll(/"path"\s+"([^"]+)"/gi)) {
    if (/^[a-z]:\\/i.test(path)) roots.add(join(path.replaceAll('\\\\', '\\'), 'steamapps'))
  }
  const games = []
  for (const root of roots) {
    for (const file of await readdir(root).catch(() => [])) {
      const id = file.match(/^appmanifest_(\d+)\.acf$/i)?.[1]
      if (!id) continue
      const text = await readFile(join(root, file), 'utf8').catch(() => '')
      const name = text.match(/"name"\s+"([^"]+)"/i)?.[1]
      const dir = text.match(/"installdir"\s+"([^"]+)"/i)?.[1]
      if (
        !dir ||
        !name ||
        /[\\/:]/.test(dir) ||
        dir === '.' ||
        dir === '..' ||
        /steamworks common redistributables/i.test(name)
      )
        continue
      const installDir = join(root, 'common', dir)
      if ((await stat(installDir).catch(() => null))?.isDirectory())
        games.push({ id: 'steam-' + id, name, installDir })
    }
  }
  return games
}

async function pick(title: string) {
  const result = await dialog.showOpenDialog({ title, properties: ['openDirectory'] })
  return result.filePaths[0]
}
export function playerTools(library: GameLibrary, onLaunch: () => void) {
  ipcMain.handle('library:steam', async () => {
    const folder = await pick('选择 Steam 安装目录或 SteamLibrary 文件夹')
    if (!folder) return null
    const items = await scanSteam(folder)
    library.importSteam(items)
    return items.length
  })
  ipcMain.handle('library:modLauncher', async (_, id: string, action: string) => {
    if (action === 'launch') {
      await library.launch(id, true)
      onLaunch()
      return
    }
    if (action === 'clear') return library.setModLauncher(id, '')
    if (action !== 'choose') throw Error('未知操作')
    const file = (
      await dialog.showOpenDialog({
        title: '选择你已安装并信任的 MOD 启动程序',
        properties: ['openFile'],
        filters: [{ name: '应用程序', extensions: ['exe'] }],
      })
    ).filePaths[0]
    if (!file) return
    const confirm = await dialog.showMessageBox({
      type: 'question',
      message: '将此程序设为独立的 MOD 启动项？',
      detail: file,
      buttons: ['取消', '确认关联'],
      cancelId: 0,
      defaultId: 0,
    })
    if (confirm.response === 1) library.setModLauncher(id, file)
  })
  ipcMain.handle('library:backup', async () => {
    const from = await pick('选择这款游戏的存档文件夹')
    if (!from) return
    const to = await pick('选择备份保存位置，建议使用其他磁盘')
    if (!to) return
    const src = await realpath(from),
      dest = await realpath(to)
    const delta = relative(src, dest)
    if (
      !delta ||
      (!isAbsolute(delta) && !delta.startsWith('..' + sep) && delta !== '..') ||
      !basename(src)
    )
      throw Error('请选择存档目录以外的位置，不能备份整个磁盘。')
    const confirm = await dialog.showMessageBox({
      type: 'question',
      message: '复制此文件夹的内容到独立备份？',
      detail: resolve(src) + ' → ' + dest,
      buttons: ['取消', '开始备份'],
      defaultId: 0,
      cancelId: 0,
    })
    if (confirm.response !== 1) return
    const folder = await mkdtemp(
      join(dest, basename(src) + '-' + new Date().toISOString().slice(0, 10) + '-'),
    )
    await cp(src, folder, {
      recursive: true,
      force: false,
      errorOnExist: true,
      filter: async (p) => !(await lstat(p)).isSymbolicLink(),
    })
    shell.showItemInFolder(folder)
    return folder
  })
}
