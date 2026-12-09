import { existsSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { app, net, shell } from 'electron'

export interface BundledRuntime {
  name: string
  path: string
}

export interface EnvironmentReport {
  vcRedistX64: boolean
  vcRedistX86: boolean
  directX: boolean
  bundled: BundledRuntime[]
}

export interface EnvironmentInstallResult {
  ok: boolean
  message: string
}

const RUNTIME_NAMES = new Map([
  ['vc_redist.x64.exe', 'VC++ 运行库 x64'],
  ['vc_redist.x86.exe', 'VC++ 运行库 x86'],
  ['dxsetup.exe', 'DirectX 安装程序'],
  ['dxwebsetup.exe', 'DirectX Web 安装程序'],
])

const VC_REDIST = {
  x64: 'https://aka.ms/vs/17/release/vc_redist.x64.exe',
  x86: 'https://aka.ms/vs/17/release/vc_redist.x86.exe',
}

export function checkEnvironment(installDir?: string): EnvironmentReport {
  const windows = process.env.SystemRoot ?? 'C:\\Windows'
  const bundled = installDir ? findBundledRuntimes(installDir) : []
  return {
    vcRedistX64: existsSync(join(windows, 'System32', 'vcruntime140.dll')),
    vcRedistX86: existsSync(join(windows, 'SysWOW64', 'vcruntime140.dll')),
    directX:
      existsSync(join(windows, 'System32', 'd3dx9_43.dll')) ||
      existsSync(join(windows, 'SysWOW64', 'd3dx9_43.dll')),
    bundled,
  }
}

export async function installMissingEnvironment(
  report: EnvironmentReport,
): Promise<EnvironmentInstallResult> {
  const opened: string[] = []
  const bundledVc = report.bundled.filter((item) => item.name.includes('VC++'))
  const bundledDx = report.bundled.find((item) => item.name.includes('DirectX'))

  for (const item of [...bundledVc, ...(bundledDx ? [bundledDx] : [])]) {
    const error = await shell.openPath(item.path)
    if (!error) opened.push(item.name)
  }

  if (!report.vcRedistX64 && !bundledVc.some((item) => item.name.includes('x64'))) {
    await openOfficialInstaller(VC_REDIST.x64, 'vc_redist.x64.exe', 'VC++ x64 官方安装程序', opened)
  }
  if (!report.vcRedistX86 && !bundledVc.some((item) => item.name.includes('x86'))) {
    await openOfficialInstaller(VC_REDIST.x86, 'vc_redist.x86.exe', 'VC++ x86 官方安装程序', opened)
  }

  if (!report.directX && !bundledDx) {
    await shell.openExternal('https://www.microsoft.com/en-us/download/details.aspx?id=35')
    opened.push('DirectX 官方下载页')
  }

  return {
    ok: true,
    message: opened.length
      ? `已打开：${opened.join('、')}。请按安装程序提示完成。`
      : '没有发现需要安装的环境。',
  }
}

async function openOfficialInstaller(
  url: string,
  fileName: string,
  label: string,
  opened: string[],
): Promise<void> {
  const target = join(app.getPath('temp'), `gamevault-${fileName}`)
  try {
    const response = await net.fetch(url, { redirect: 'follow' })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    writeFileSync(target, Buffer.from(await response.arrayBuffer()))
    const error = await shell.openPath(target)
    if (error) throw new Error(error)
    opened.push(label)
  } catch {
    await shell.openExternal(url)
    opened.push(`${label}下载页`)
  }
}

function findBundledRuntimes(installDir: string): BundledRuntime[] {
  const found: BundledRuntime[] = []
  let visited = 0
  const walk = (dir: string, depth: number): void => {
    if (depth > 3 || found.length >= 8 || visited > 1800) return
    let entries: string[] = []
    try {
      entries = readdirSync(dir)
    } catch {
      return
    }
    for (const entry of entries) {
      visited += 1
      if (found.length >= 8 || visited > 1800) return
      const full = join(dir, entry)
      try {
        const stat = statSync(full)
        if (stat.isDirectory()) {
          walk(full, depth + 1)
          continue
        }
        const name = entry.toLowerCase()
        const label = RUNTIME_NAMES.get(name)
        if (label) found.push({ name: label, path: full })
      } catch {
        // Ignore inaccessible files.
      }
    }
  }
  walk(installDir, 0)
  return found
}
