const { execFileSync } = require('node:child_process')
const { createHash } = require('node:crypto')
const { copyFileSync, mkdirSync, readFileSync, statSync } = require('node:fs')
const { join } = require('node:path')
const { version } = require('../package.json')

// One build per CPU keeps NSIS and its updater manifest on the same architecture.
// Windows electron-updater otherwise selects the first .exe in a shared manifest.
const output = join('release', 'v' + version)
mkdirSync(output, { recursive: true })
for (const [arch, label] of [['x64', 'x64'], ['ia32', 'x86']]) {
  const dir = join('release', label)
  const exe = `GameVault-Setup-${version}-${label}.exe`
  const args = [
    require.resolve('electron-builder/cli.js'), '--win', 'nsis', '--' + arch, '--publish', 'never',
    '--config.directories.output=' + dir, '--config.artifactName=' + exe,
  ]
  if (process.env.GAMEVAULT_ELECTRON_DIST) {
    args.push('--config.electronDist=' + process.env.GAMEVAULT_ELECTRON_DIST)
  }
  execFileSync(process.execPath, args, { stdio: 'inherit' })

  const manifest = join(dir, 'latest.yml')
  const metadata = readFileSync(manifest, 'utf8')
  const sha512 = createHash('sha512').update(readFileSync(join(dir, exe))).digest('base64')
  const lines = metadata.split(/\r?\n/).map(line => line.trim())
  if (!lines.includes('version: ' + version) || !lines.includes('- url: ' + exe)
    || lines.filter(line => line.startsWith('- url:')).length !== 1
    || !lines.includes('sha512: ' + sha512) || !lines.includes('size: ' + statSync(join(dir, exe)).size)) {
    throw new Error('Invalid update metadata for ' + exe)
  }
  for (const name of [exe, exe + '.blockmap']) {
    copyFileSync(join(dir, name), join(output, name))
  }
  copyFileSync(manifest, join(output, 'latest-' + label + '.yml'))
  console.log('Verified ' + exe)
}
